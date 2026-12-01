import type { NextFunction, Request, Response } from "express";
import { eventService } from "./event.service";
import { sendSuccess } from "../../utils/sendSuccess";

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, description, category, date, location, total_seats, price } = req.body ?? {};

    if (!title || !description || !category || !date || !location || !total_seats || price === undefined) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }

    const result = await eventService.createEventIntoDB(
      { title, description, category, date, location, total_seats, price },
      req.user!.id,
    );
    sendSuccess(res, result, "Event created successfully", 201);
  } catch (error) {
    next(error);
  }
};

export const eventController = { createEvent };
