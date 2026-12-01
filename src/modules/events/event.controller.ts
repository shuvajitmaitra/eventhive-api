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

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }

    const body = req.body ?? {};
    const allowed = ["title", "description", "category", "date", "location", "total_seats", "price"] as const;
    const payload: any = {};
    for (const key of allowed) {
      if (body[key] !== undefined) payload[key] = body[key];
    }

    if (Object.keys(payload).length === 0) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }

    if (payload.total_seats !== undefined) {
      const totalSeats = Number(payload.total_seats);
      if (!Number.isInteger(totalSeats) || totalSeats <= 0) {
        throw Object.assign(new Error("Validation failed"), { status: 400 });
      }
      payload.total_seats = totalSeats;
    }
    if (payload.price !== undefined) {
      const price = Number(payload.price);
      if (!Number.isFinite(price) || price < 0) {
        throw Object.assign(new Error("Validation failed"), { status: 400 });
      }
      payload.price = price;
    }

    const result = await eventService.updateEventInDB(id, req.user!.id, payload);
    sendSuccess(res, result, "Event updated successfully", 200);
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }

    const result = await eventService.deleteEventFromDB(id, req.user!.id);
    sendSuccess(res, result, "Event deleted successfully", 200);
  } catch (error) {
    next(error);
  }
};

export const eventController = { createEvent, getAllEvents, getEventById, updateEvent, deleteEvent };
