import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config";

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: "organizer" | "attendee" };
    }
  }
}

const verifyToken = (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.header("Authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

    if (!token) {
      throw Object.assign(new Error("Missing or invalid token"), { status: 401 });
    }

    req.user = jwt.verify(token, config.jwt_secret) as { id: number; role: "organizer" | "attendee" };
    next();
  } catch {
    next(Object.assign(new Error("Missing or invalid token"), { status: 401 }));
  }
};

const requireOrganizer = (req: Request, _res: Response, next: NextFunction) => {
  try {
    if (req.user?.role !== "organizer") {
      throw Object.assign(new Error("Caller is not an organizer"), { status: 403 });
    }
    next();
  } catch (error) {
    next(error);
  }
};

const requireAttendee = (req: Request, _res: Response, next: NextFunction) => {
  try {
    if (req.user?.role !== "attendee") {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }
    next();
  } catch (error) {
    next(error);
  }
};

const requireAttendeeOrOrganizer = (req: Request, _res: Response, next: NextFunction) => {
  try {
    if (req.user?.role !== "attendee" && req.user?.role !== "organizer") {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }
    next();
  } catch (error) {
    next(error);
  }
};

export const authMiddleware = { verifyToken, requireOrganizer, requireAttendee, requireAttendeeOrOrganizer };
