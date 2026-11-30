import type { Request, Response } from 'express';
import * as eventService from './event.service';
import { eventPatchSchema, eventSchema, eventSearchSchema } from './event.validation';
import { asyncHandler } from '../../utils/async-handler';
import { parseId } from '../../utils/parse-id';
import sendResponse from '../../utils/send-response';

const create = asyncHandler(async (req: Request, res: Response) => {
  const input = eventSchema.parse(req.body);
  const data = await eventService.create(input, req.user!.id);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Event created successfully',
    data,
  });
});

const list = asyncHandler(async (req: Request, res: Response) => {
  const { search } = eventSearchSchema.parse(req.query);
  const data = await eventService.list(search);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Events retrieved successfully',
    data,
  });
});

const get = asyncHandler(async (req: Request, res: Response) => {
  const paramId = Array.isArray(req.params.id) ? req.params.id[0] ?? '' : req.params.id;
  const data = await eventService.get(parseId(paramId));

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Event retrieved successfully',
    data,
  });
});

const update = asyncHandler(async (req: Request, res: Response) => {
  const paramId = Array.isArray(req.params.id) ? req.params.id[0] ?? '' : req.params.id;
  const id = parseId(paramId);
  const input = eventPatchSchema.parse(req.body);

  await eventService.assertOwner(id, req.user!);
  const data = await eventService.update(id, req.user!, input);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Event updated successfully',
    data,
  });
});

const remove = asyncHandler(async (req: Request, res: Response) => {
  const paramId = Array.isArray(req.params.id) ? req.params.id[0] ?? '' : req.params.id;
  await eventService.remove(parseId(paramId), req.user!);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Event deleted successfully',
    data: null,
  });
});

export const eventController = { create, list, get, update, remove };
