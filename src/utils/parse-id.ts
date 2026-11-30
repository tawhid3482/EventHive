import { z } from 'zod';
import { AppError } from './app-error';

const idSchema = z.string().regex(/^[1-9]\d*$/, 'Invalid id').transform(Number);

export function parseId(id: string): number {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) {
    throw new AppError(
      400,
      'Invalid id',
      parsed.error.issues.map((issue) => ({ field: 'id', message: issue.message })),
    );
  }

  return parsed.data;
}
