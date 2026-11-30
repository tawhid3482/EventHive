import { z } from 'zod';

export const eventSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  category: z.string().trim().min(1),
  date: z.string().datetime({ offset: true }).transform((value) => new Date(value)),
  location: z.string().trim().min(1),
  total_seats: z.number().int().positive(),
  price: z.number().finite().nonnegative().refine(
    (value) => Number.isInteger(value * 100),
    'Must have at most 2 decimal places',
  ),
}).strict();

export const eventPatchSchema = eventSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const eventSearchSchema = z.object({
  search: z.string().optional(),
}).strict();
