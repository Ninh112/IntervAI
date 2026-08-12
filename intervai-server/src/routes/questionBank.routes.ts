import { Router } from 'express';
import {
  getQuestionBankCategories,
  getLearningQuestions,
  getQuizQuestions,
  scoreQuizAnswers,
} from '../controllers/questionBank.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/categories', getQuestionBankCategories);
router.get('/learning/:profession', getLearningQuestions);
router.get('/quiz/:profession', getQuizQuestions);
router.post('/quiz/score', requireAuth, scoreQuizAnswers);

export default router;
