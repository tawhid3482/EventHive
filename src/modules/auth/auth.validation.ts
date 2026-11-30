import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(['attendee', 'organizer']).optional(),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
}).strict();
