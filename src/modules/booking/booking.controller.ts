import type { Request, Response } from 'express';
import * as bookingService from './booking.service';
import { createBookingSchema } from './booking.validation';
import { asyncHandler } from '../../utils/async-handler';
import { parseId } from '../../utils/parse-id';
import sendResponse from '../../utils/send-response';

const create = asyncHandler(async (req: Request, res: Response) => {
  const input = createBookingSchema.parse(req.body);
  const data = await bookingService.create(
    input.event_id,
    req.user!.id,
    input.tickets_booked,
  );

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Tickets booked successfully',
    data,
  });
});

const list = asyncHandler(async (req: Request, res: Response) => {
  const data = await bookingService.list(req.user!.id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Bookings retrieved successfully',
    data,
  });
});

const cancel = asyncHandler(async (req: Request, res: Response) => {
  const data = await bookingService.cancel(
    parseId(req.params.id as string),
    req.user!.id,
  );

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Booking cancelled successfully',
    data,
  });
});

export const bookingController = { create, list, cancel };
