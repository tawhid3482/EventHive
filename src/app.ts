import express from 'express';
import cors from 'cors';
import { authRoutes } from './modules/auth/auth.routes';
import { eventRoutes } from './modules/event/event.routes';
import { bookingRoutes } from './modules/booking/booking.routes';
import { errorHandler } from './middleware/error.middleware';
import { initDB } from './config/db';

export const app = express();

let databaseInitialization: Promise<void> | undefined;
export const ensureDatabaseInitialized = (): Promise<void> => {
  databaseInitialization ??= initDB();
  return databaseInitialization;
};

app.use(cors());
app.use(express.json());
app.use((_req, _res, next) => {
  void ensureDatabaseInitialized().then(() => next()).catch(next);
});
app.get('/', (_req, res) => res.json({ success: true, message: 'EventHive API is running' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

export default app;
