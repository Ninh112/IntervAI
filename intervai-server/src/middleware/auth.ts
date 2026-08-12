import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
};

export type AuthenticatedRequest = Request & {
  user?: AuthUser;
};

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Missing JWT_SECRET in environment variables.');
  }
  return secret;
};

export const signAuthToken = (user: AuthUser) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
};

export const verifyAuthToken = (token: string): AuthUser => {
  const payload = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
  if (!payload?.id || !payload?.email) {
    throw new Error('Invalid token payload.');
  }

  return {
    id: String(payload.id),
    email: String(payload.email),
    name: String(payload.name || 'User'),
  };
};

export const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
      return;
    }

    req.user = verifyAuthToken(token);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token. Please log in again.' });
  }
};
