import { Router } from 'express';
import { authController } from './auth.controller';

export const authRoutes = Router();
authRoutes.post('/signup', authController.signup);
authRoutes.post('/login', authController.login);
