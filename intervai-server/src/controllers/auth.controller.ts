import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.model.js';
import { signAuthToken, type AuthenticatedRequest } from '../middleware/auth.js';
import { toPublicUser } from '../utils/publicUser.js';

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = normalizeEmail(String(req.body?.email || ''));
    const password = String(req.body?.password || '');

    if (!name || name.length < 2) {
      res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
      return;
    }

    if (!email || !email.includes('@')) {
      res.status(400).json({ success: false, message: 'A valid email is required.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    const publicUser = toPublicUser(user);

    const token = signAuthToken({
      id: publicUser.id,
      email: publicUser.email,
      name: publicUser.name,
    });

    res.status(201).json({
      success: true,
      data: {
        token,
        user: publicUser,
      },
    });
  } catch (error: any) {
    console.error('❌ Error registering user:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const email = normalizeEmail(String(req.body?.email || ''));
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and password are required.' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const publicUser = toPublicUser(user);
    const token = signAuthToken({
      id: publicUser.id,
      email: publicUser.email,
      name: publicUser.name,
    });

    res.status(200).json({
      success: true,
      data: {
        token,
        user: publicUser,
      },
    });
  } catch (error: any) {
    console.error('❌ Error logging in:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};

export const me = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    res.status(200).json({
      success: true,
      data: { user: toPublicUser(user) },
    });
  } catch (error: any) {
    console.error('❌ Error fetching current user:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};
