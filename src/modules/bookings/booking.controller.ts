import type { NextFunction, Request, Response } from "express";
import { bookingService } from "./booking.service";
import { sendSuccess } from "../../utils/sendSuccess";

const createBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { event_id, tickets_booked } = req.body ?? {};

    if (event_id === undefined || tickets_booked === undefined) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }

    const eventId = Number(event_id);
    const ticketsBooked = Number(tickets_booked);

    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw Object.assign(new Error("Invalid event id"), { status: 400 });
    }

    if (!Number.isInteger(ticketsBooked) || ticketsBooked <= 0) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }

    const result = await bookingService.createBookingIntoDB(
      { event_id: eventId, tickets_booked: ticketsBooked },
      req.user!.id,
    );

    sendSuccess(res, result, "Tickets booked successfully", 201);
  } catch (error) {
    next(error);
  }
};

const getUserBookings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await bookingService.getUserBookingsFromDB(req.user!.id);
    sendSuccess(res, result, "Bookings retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bookingId = Number(req.params.id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw Object.assign(new Error("Invalid booking id"), { status: 400 });
    }

    const result = await bookingService.cancelBookingInDB(bookingId, req.user!.id);
    sendSuccess(res, result, "Booking cancelled successfully", 200);
  } catch (error) {
    next(error);
  }
};

export const bookingController = { createBooking, getUserBookings, cancelBooking };
