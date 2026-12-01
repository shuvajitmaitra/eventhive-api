import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.get("/", authMiddleware.verifyToken, bookingController.getUserBookings);

router.patch("/:id/cancel", authMiddleware.verifyToken, bookingController.cancelBooking);

router.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.requireAttendeeOrOrganizer,
  bookingController.createBooking,
);

export const bookingRouter = router;
