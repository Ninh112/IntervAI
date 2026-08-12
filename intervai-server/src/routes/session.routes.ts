import { Router } from 'express';
import multer from 'multer';
import {
  startInterviewSession,
  evaluateInterviewSession,
  getInterviewResult,
  getInterviewSession,
  listInterviewSessions,
  transcribeInterviewAudio,
} from '../controllers/session.controller.js';
import { requireAuth } from '../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

const router = Router();

router.use(requireAuth);

router.post('/start', upload.single('cv'), startInterviewSession);
router.post('/evaluate', evaluateInterviewSession);
router.post('/transcribe', audioUpload.single('audio'), transcribeInterviewAudio);
router.get('/', listInterviewSessions);
router.get('/:sessionId/result', getInterviewResult);
router.get('/:sessionId', getInterviewSession);

export default router;
