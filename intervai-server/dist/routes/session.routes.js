import { Router } from 'express';
import { startInterviewSession } from '../controllers/session.controller.js';
const router = Router();
// POST /api/sessions/start
router.post('/start', startInterviewSession);
export default router;
//# sourceMappingURL=session.routes.js.map