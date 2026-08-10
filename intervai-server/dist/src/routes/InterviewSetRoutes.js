import { Router } from 'express';
import { generateSetFromJD } from '../controllers/InterviewSetControllers.js';
const router = Router();
// Endpoint: POST /api/interview-sets/generate
router.post('/generate', generateSetFromJD);
export default router;
//# sourceMappingURL=InterviewSetRoutes.js.map