import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { requireAuth } from '../middleware/auth.js';
import {
  avatarsRoot,
  getProfile,
  saveProfileCv,
  updateProfile,
  uploadAvatar,
} from '../controllers/profile.controller.js';

const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, avatarsRoot),
    filename: (req, file, cb) => {
      const userId = (req as any).user?.id || 'user';
      const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
      cb(null, `${userId}-${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image uploads are allowed for avatars.'));
      return;
    }
    cb(null, true);
  },
});

const cvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

const router = Router();

router.use(requireAuth);
router.get('/', getProfile);
router.patch('/', updateProfile);
router.post('/avatar', avatarUpload.single('avatar'), uploadAvatar);
router.post('/cv', cvUpload.single('cv'), saveProfileCv);

export default router;
