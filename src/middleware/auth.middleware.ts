import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';
import type { Role } from '../utils/types';

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : header;
  if (!token) return next(new AppError(401, 'Unauthorized'));
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string' || typeof decoded.id !== 'number' || !['attendee', 'organizer'].includes(String(decoded.role))) throw new Error('Invalid token payload');
    req.user = { id: decoded.id, role: decoded.role as Role };
    next();
  } catch {
    next(new AppError(401, 'Unauthorized'));
  }
};

export const requireRole = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(new AppError(401, 'Unauthorized'));
  if (!roles.includes(req.user.role)) return next(new AppError(403, 'Forbidden'));
  next();
};
