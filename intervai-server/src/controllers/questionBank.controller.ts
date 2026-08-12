import type { Response } from 'express';
import mongoose from 'mongoose';
import QuestionBank from '../models/QuestionBank.model.js';
import QuizResult from '../models/QuizResult.model.js';
import { redis } from '../config/redis.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { Request } from 'express';

const getCache = async (key: string) => {
  try {
    const cached = await redis.get(key);
    return typeof cached === 'string' ? JSON.parse(cached) : cached;
  } catch (error) {
    console.warn(`Unable to read Redis cache for ${key}:`, error);
    return null;
  }
};

const setCache = async (key: string, value: unknown, ttlSeconds = 86400) => {
  try {
    await redis.set(key, JSON.stringify(value), { ex: ttlSeconds });
  } catch (error) {
    console.warn(`Unable to write Redis cache for ${key}:`, error);
  }
};

const resolveProfession = (raw: string | string[] | undefined) => {
  const value = Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
  return decodeURIComponent(value).trim();
};

const professionFilter = (profession: string) => ({
  profession: { $regex: `^${profession.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
});

export const getQuestionBankCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const cacheKey = 'question_bank_categories';
    const cached = await getCache(cacheKey);
    if (cached) {
      res.status(200).json({ success: true, data: cached });
      return;
    }

    const professions = await QuestionBank.distinct('profession');
    const ordered = [
      'IT',
      'Marketing',
      'HR',
      'Finance',
      'Business Analysis',
      'Product Management',
      'Sales',
      'Data Science',
    ].filter((name) => professions.some((p) => p.toLowerCase() === name.toLowerCase()));

    const remaining = professions.filter(
      (p) => !ordered.some((name) => name.toLowerCase() === p.toLowerCase())
    );
    const result = [...ordered, ...remaining.sort()];

    await setCache(cacheKey, result);
    res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    console.error('❌ Error fetching question bank categories:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const getLearningQuestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const normalizedProfession = resolveProfession(req.params.profession);
    if (!normalizedProfession) {
      res.status(400).json({ success: false, message: 'Profession slug is required.' });
      return;
    }

    const cacheKey = `question_bank_learning_${normalizedProfession.toLowerCase()}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      res.status(200).json({ success: true, data: cached });
      return;
    }

    const questions = await QuestionBank.find(professionFilter(normalizedProfession))
      .select('question detailed_answer multiple_choice_options profession category')
      .lean();

    await setCache(cacheKey, questions);
    res.status(200).json({ success: true, data: questions });
  } catch (error: any) {
    console.error('❌ Error fetching learning questions:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const getQuizQuestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const normalizedProfession = resolveProfession(req.params.profession);
    const count = Math.min(Math.max(Number(req.query.count || 15), 1), 50);
    if (!normalizedProfession) {
      res.status(400).json({ success: false, message: 'Profession slug is required.' });
      return;
    }

    // Do not cache quiz samples so each quiz attempt can draw a fresh set.
    const questions = await QuestionBank.aggregate([
      { $match: professionFilter(normalizedProfession) },
      { $sample: { size: count } },
      {
        $project: {
          question: 1,
          category: 1,
          profession: 1,
          multiple_choice_options: {
            label: 1,
            text: 1,
          },
        },
      },
    ]);

    const formatted = questions.map((question: any) => ({
      _id: question._id,
      profession: question.profession,
      category: question.category,
      question: question.question,
      multiple_choice_options: question.multiple_choice_options,
    }));

    res.status(200).json({ success: true, data: formatted });
  } catch (error: any) {
    console.error('❌ Error generating quiz questions:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const scoreQuizAnswers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { answers, profession } = req.body;
    if (!Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ success: false, message: 'Answers array is required.' });
      return;
    }

    const questionIds = answers.map((item: any) => new mongoose.Types.ObjectId(item.questionId));
    const questions = await QuestionBank.find({ _id: { $in: questionIds } }).lean();

    const scoredAnswers = answers.map((item: any) => {
      const question = questions.find((q) => q._id.toString() === item.questionId);
      const correctOption = question?.multiple_choice_options.find((option) => option.is_correct);
      const selectedLabel = item.selectedLabel?.toString().toUpperCase();
      const correct = correctOption?.label === selectedLabel;
      return {
        questionId: item.questionId,
        selectedLabel,
        correctLabel: correctOption?.label || null,
        correct,
      };
    });

    const correctCount = scoredAnswers.filter((item) => item.correct).length;
    const score = Math.round((correctCount / answers.length) * 100);
    const resolvedProfession =
      String(profession || questions[0]?.profession || 'General').trim() || 'General';

    const saved = await QuizResult.create({
      user_id: req.user.id,
      profession: resolvedProfession,
      score,
      total_questions: answers.length,
      correct_count: correctCount,
    });

    res.status(200).json({
      success: true,
      data: {
        totalQuestions: answers.length,
        correctCount,
        score,
        results: scoredAnswers,
        quizResultId: saved._id,
      },
    });
  } catch (error: any) {
    console.error('❌ Error scoring quiz answers:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};
