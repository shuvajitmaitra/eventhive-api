import "dotenv/config";
import express from "express";
import globalErrorHandler from "./middleware/error.middleware";
import { authRouter } from "./modules/auth/auth.route";
import { eventRouter } from "./modules/events/event.route";
import { bookingRouter } from "./modules/bookings/booking.route";

const app = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "This is form the root route",
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({ success: true, status: "ok", uptime: process.uptime() });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.use(globalErrorHandler);

export default app;
