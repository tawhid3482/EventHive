import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/app-error';

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ success: false, message: 'Validation Error', errors: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ success: false, message: error.message, ...(error.errors ? { errors: error.errors } : {}) });
    return;
  }
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
    res.status(409).json({ success: false, message: 'Email already registered' });
    return;
  }
  console.error(error);
  res.status(500).json({ success: false, message: 'Internal server error' });
};
