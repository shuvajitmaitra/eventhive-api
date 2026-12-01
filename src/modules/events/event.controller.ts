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

const getAllEvents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const result = await eventService.getAllEventsFromDB(search);
    sendSuccess(res, result, "Events retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
};

const getEventById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }

    const result = await eventService.getEventByIdFromDB(id);
    sendSuccess(res, result, "Event retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
};

export const eventController = { createEvent, getAllEvents, getEventById };
