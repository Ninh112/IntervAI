import type { IUser } from '../models/User.model.js';

export const toPublicUser = (user: IUser | { _id: { toString(): string }; name: string; email: string; avatarUrl?: string; cv_filename?: string; cv_text?: string }) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarUrl || '',
  cvFilename: user.cv_filename || '',
  hasCv: Boolean(user.cv_text && String(user.cv_text).trim()),
});
