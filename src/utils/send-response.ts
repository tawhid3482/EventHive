import type { Response } from 'express';

type SendResponseOptions<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
};

export default function sendResponse<T>(
  res: Response,
  { statusCode, success, message, data }: SendResponseOptions<T>,
): void {
  res.status(statusCode).json({ success, message, data });
}
