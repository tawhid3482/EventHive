import type { Request, Response } from 'express';
import * as authService from './auth.service';
import { loginSchema, signupSchema } from './auth.validation';
import { asyncHandler } from '../../utils/async-handler';
import sendResponse from '../../utils/send-response';

const signup = asyncHandler(async (req: Request, res: Response) => {
  const input = signupSchema.parse(req.body);
  const data = await authService.signup(input);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'User registered successfully',
    data,
  });
});

const login = asyncHandler(async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const data = await authService.login(input.email, input.password);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Login successful',
    data,
  });
});

export const authController = { signup, login };
