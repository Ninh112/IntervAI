import type { Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import User from '../models/User.model.js';
import InterviewSession from '../models/InterviewSession.model.js';
import QuizResult from '../models/QuizResult.model.js';
import { extractCvText } from '../utils/extractCvText.js';
import { toPublicUser } from '../utils/publicUser.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const uploadsRoot = path.resolve(__dirname, '../../uploads');
export const avatarsRoot = path.join(uploadsRoot, 'avatars');

fs.mkdirSync(avatarsRoot, { recursive: true });

export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const [interviews, quizzes] = await Promise.all([
      InterviewSession.find({ candidate_id: req.user.id })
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
        .lean(),
      QuizResult.find({ user_id: req.user.id }).sort({ created_at: -1 }).limit(50).lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        user: toPublicUser(user),
        interviews: interviews.map((session) => ({
          _id: session._id,
          profession: session.profession,
          job_title: session.job_title,
          difficulty: session.difficulty,
          status: session.status,
          overall_score: session.evaluation?.overall_score ?? session.overall_score ?? 0,
          summary: session.evaluation?.summary || '',
          created_at: session.created_at,
        })),
        quizzes: quizzes.map((quiz) => ({
          _id: quiz._id,
          profession: quiz.profession,
          score: quiz.score,
          total_questions: quiz.total_questions,
          correct_count: quiz.correct_count,
          created_at: quiz.created_at,
        })),
      },
    });
  } catch (error: any) {
    console.error('❌ Error fetching profile:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const name = String(req.body?.name || '').trim();
    if (!name || name.length < 2) {
      res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
      return;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name },
      { new: true }
    );
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.status(200).json({ success: true, data: { user: toPublicUser(user) } });
  } catch (error: any) {
    console.error('❌ Error updating profile:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const uploadAvatar = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const file = (req as AuthenticatedRequest & { file?: Express.Multer.File }).file;
    if (!file) {
      res.status(400).json({ success: false, message: 'Avatar image is required.' });
      return;
    }

    const avatarUrl = `/uploads/avatars/${file.filename}`;
    const user = await User.findByIdAndUpdate(req.user.id, { avatarUrl }, { new: true });
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.status(200).json({ success: true, data: { user: toPublicUser(user) } });
  } catch (error: any) {
    console.error('❌ Error uploading avatar:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const saveProfileCv = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const cvTextInput = String(req.body?.cvText || '').trim();
    const file = (req as AuthenticatedRequest & { file?: Express.Multer.File }).file;
    const cvText = await extractCvText(file, cvTextInput);

    if (!cvText) {
      res.status(400).json({
        success: false,
        message: 'Unable to read CV. Upload PDF/DOCX/TXT or paste CV text.',
      });
      return;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        cv_text: cvText,
        cv_filename: file?.originalname || 'saved-cv.txt',
      },
      { new: true }
    );

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.status(200).json({ success: true, data: { user: toPublicUser(user) } });
  } catch (error: any) {
    console.error('❌ Error saving profile CV:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};
