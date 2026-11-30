import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { eventController } from './event.controller';

export const eventRoutes = Router();
eventRoutes.get('/', eventController.list);
eventRoutes.get('/:id', eventController.get);
eventRoutes.post('/', authenticate, requireRole('organizer'), eventController.create);
eventRoutes.patch('/:id', authenticate, eventController.update);
eventRoutes.delete('/:id', authenticate, eventController.remove);
