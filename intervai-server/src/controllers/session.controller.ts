import type { Response } from 'express';
import InterviewSession from '../models/InterviewSession.model.js';
import InteractionLog from '../models/InteractionLog.model.js';
import User from '../models/User.model.js';
import { redis } from '../config/redis.js';
import { extractCvText } from '../utils/extractCvText.js';
import { AI_TRANSCRIBE_MODEL, openai } from '../config/openai.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  generateEvaluation,
  generateOpening,
  loadProfessionQuestions,
} from '../utils/interviewEngine.js';

const cacheSessionState = async (sessionId: string, sessionData: unknown) => {
  try {
    await redis.set(`session_state_${sessionId}`, JSON.stringify(sessionData), { ex: 86400 });
  } catch (error) {
    console.warn('Unable to cache session state:', error);
  }
};

export const startInterviewSession = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const body = req.body || {};
    const profession = String(body.profession || 'IT').trim();
    const jobTitle = String(body.jobTitle || '').trim();
    const jobDescription = String(body.jobDescription || '').trim();
    const difficulty = String(body.difficulty || 'Mid').trim();
    const cvTextInput = String(body.cvText || '').trim();
    const file = (req as AuthenticatedRequest & { file?: Express.Multer.File }).file;

    if (!jobTitle || !jobDescription) {
      res.status(400).json({
        success: false,
        message: 'jobTitle and jobDescription are required.',
      });
      return;
    }

    const useSavedCv = String(body.useSavedCv || '') === 'true';
    const account = await User.findById(req.user.id);
    if (!account) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    let cvText = '';
    let cvFilename = '';

    if (file || cvTextInput) {
      cvText = await extractCvText(file, cvTextInput);
      cvFilename = file?.originalname || 'pasted-cv.txt';
      if (cvText) {
        account.cv_text = cvText;
        account.cv_filename = cvFilename;
        await account.save();
      }
    } else if (useSavedCv && account.cv_text) {
      cvText = account.cv_text;
      cvFilename = account.cv_filename || 'saved-cv.txt';
    }

    if (!cvText) {
      res.status(400).json({
        success: false,
        message: 'Upload a CV, paste CV text, or use the CV saved on your profile.',
      });
      return;
    }

    const questionPrompts = await loadProfessionQuestions(profession, 12, difficulty);
    const opening = await generateOpening({
      profession,
      jobTitle,
      jobDescription,
      difficulty,
      cvText,
      questionPrompts,
    });

    const interviewSession = await InterviewSession.create({
      candidate_id: req.user.id,
      profession,
      job_title: jobTitle,
      job_description: jobDescription,
      difficulty,
      cv_text: cvText,
      cv_filename: cvFilename,
      question_prompts: questionPrompts,
      status: 'in_progress',
      overall_score: 0,
      candidate_profile: opening.profile,
      interview_strategy: opening.strategy,
    });

    await InteractionLog.create({
      session_id: interviewSession._id,
      turn_number: 0,
      ai_question: opening.initialGreeting,
      user_answer_transcript: '',
      ai_feedback: 'Interview opened.',
      score: 0,
    });

    await cacheSessionState(interviewSession._id.toString(), {
      sessionId: interviewSession._id,
      profession,
      job_title: jobTitle,
      status: interviewSession.status,
      candidate_profile: opening.profile,
      interview_strategy: opening.strategy,
    });

    res.status(201).json({
      success: true,
      data: {
        sessionId: interviewSession._id,
        profession,
        jobTitle,
        difficulty,
        profile: opening.profile,
        strategy: opening.strategy,
        initialGreeting: opening.initialGreeting,
        usedFallbackAi: opening.usedFallback,
      },
    });
  } catch (error: any) {
    console.error('❌ Error starting interview session:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const listInterviewSessions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const filter: Record<string, unknown> = { candidate_id: req.user.id };

    if (status && ['pending', 'in_progress', 'completed'].includes(status)) {
      filter.status = status;
    }

    const sessions = await InterviewSession.find(filter)
      .select({
        profession: 1,
        job_title: 1,
        difficulty: 1,
        status: 1,
        overall_score: 1,
        created_at: 1,
        'evaluation.overall_score': 1,
        'evaluation.summary': 1,
      })
      .sort({ created_at: -1 })
      .lean();

    const history = sessions.map((session) => ({
      _id: session._id,
      profession: session.profession,
      job_title: session.job_title,
      difficulty: session.difficulty,
      status: session.status,
      overall_score: session.evaluation?.overall_score ?? session.overall_score ?? 0,
      summary: session.evaluation?.summary || '',
      created_at: session.created_at,
    }));

    res.status(200).json({ success: true, data: { sessions: history } });
  } catch (error: any) {
    console.error('❌ Error listing interview sessions:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const getInterviewSession = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { sessionId } = req.params;
    if (!sessionId) {
      res.status(400).json({ success: false, message: 'sessionId is required.' });
      return;
    }

    const session = await InterviewSession.findOne({
      _id: sessionId,
      candidate_id: req.user.id,
    }).lean();
    if (!session) {
      res.status(404).json({ success: false, message: 'Interview session not found.' });
      return;
    }

    const opening = await InteractionLog.findOne({ session_id: sessionId, turn_number: 0 }).lean();

    res.status(200).json({
      success: true,
      data: {
        session: {
          _id: session._id,
          profession: session.profession,
          job_title: session.job_title,
          job_description: session.job_description,
          difficulty: session.difficulty,
          status: session.status,
          candidate_profile: session.candidate_profile,
          interview_strategy: session.interview_strategy,
          cv_filename: session.cv_filename,
        },
        initialGreeting: opening?.ai_question || `Welcome to your ${session.job_title} interview.`,
      },
    });
  } catch (error: any) {
    console.error('❌ Error fetching interview session:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const evaluateInterviewSession = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { sessionId } = req.body;

    if (!sessionId) {
      res.status(400).json({ success: false, message: 'sessionId is required for evaluation.' });
      return;
    }

    const session = await InterviewSession.findOne({
      _id: sessionId,
      candidate_id: req.user.id,
    });
    if (!session) {
      res.status(404).json({ success: false, message: 'Interview session not found.' });
      return;
    }

    const history = await InteractionLog.find({
      session_id: sessionId,
      turn_number: { $gte: 1 },
    })
      .sort({ turn_number: 1 })
      .lean();

    const transcript = history
      .map((turn) => `Question: ${turn.ai_question}\nAnswer: ${turn.user_answer_transcript}`)
      .join('\n\n');

    const evaluationResult = await generateEvaluation(
      {
        profession: session.profession || 'IT',
        jobTitle: session.job_title,
        jobDescription: session.job_description,
        difficulty: session.difficulty,
        cvText: session.cv_text || '',
        questionPrompts: session.question_prompts || [],
        candidateProfile: session.candidate_profile,
        interviewStrategy: session.interview_strategy,
      },
      transcript,
      history.length
    );

    const evaluation = {
      strengths: String(evaluationResult.strengths ?? ''),
      weaknesses: String(evaluationResult.weaknesses ?? ''),
      suggestions: String(evaluationResult.suggestions ?? ''),
      overall_score: Number(evaluationResult.overall_score) || 0,
      summary: String(evaluationResult.summary ?? ''),
    };

    session.status = 'completed';
    session.evaluation = evaluation;
    session.overall_score = evaluation.overall_score;
    await session.save();

    await cacheSessionState(sessionId, {
      sessionId,
      status: session.status,
      overall_score: session.overall_score,
      evaluation,
    });

    res.status(200).json({
      success: true,
      data: {
        evaluation,
        usedFallbackAi: evaluationResult.usedFallback,
      },
    });
  } catch (error: any) {
    console.error('❌ Error evaluating interview session:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const getInterviewResult = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { sessionId } = req.params;
    if (!sessionId) {
      res.status(400).json({ success: false, message: 'sessionId is required.' });
      return;
    }

    const session = await InterviewSession.findOne({
      _id: sessionId,
      candidate_id: req.user.id,
    }).lean();
    if (!session) {
      res.status(404).json({ success: false, message: 'Interview session not found.' });
      return;
    }

    res.status(200).json({ success: true, data: { session } });
  } catch (error: any) {
    console.error('❌ Error fetching interview result:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const transcribeInterviewAudio = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const file = (req as AuthenticatedRequest & { file?: Express.Multer.File }).file;
    if (!file?.buffer?.length) {
      res.status(400).json({ success: false, message: 'audio file is required.' });
      return;
    }

    const extension = file.originalname?.includes('.')
      ? file.originalname.split('.').pop()
      : file.mimetype?.includes('webm')
        ? 'webm'
        : file.mimetype?.includes('mp4')
          ? 'mp4'
          : 'webm';

    const audioFile = new File([new Uint8Array(file.buffer)], `answer.${extension}`, {
      type: file.mimetype || 'audio/webm',
    });

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: AI_TRANSCRIBE_MODEL,
    });

    const text = String(transcription.text || '').trim();
    res.status(200).json({ success: true, data: { text } });
  } catch (error: any) {
    console.error('❌ Error transcribing interview audio:', error);
    res.status(500).json({
      success: false,
      message: error?.message || 'Unable to transcribe audio.',
      error: error?.message,
    });
  }
};
