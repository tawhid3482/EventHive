import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { bookingController } from './booking.controller';

export const bookingRoutes = Router();
bookingRoutes.post('/', authenticate, bookingController.create);
bookingRoutes.get('/', authenticate, bookingController.list);
bookingRoutes.patch('/:id/cancel', authenticate, bookingController.cancel);
