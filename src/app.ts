import "dotenv/config";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import globalErrorHandler from "./middleware/error.middleware";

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
app.use(globalErrorHandler);

export default app;
