import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import { sendSuccess } from "../../utils/sendSuccess";

const createUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role } = req.body ?? {};

    if (!name || !email || !password) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }

    if (role !== undefined && role !== "organizer" && role !== "attendee") {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }

    const result = await authService.createUserIntoDB({ name, email, password, role });
    sendSuccess(res, result.rows[0], "User registered successfully", 201);
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body ?? {};

    if (!email || !password) {
      throw Object.assign(new Error("Validation failed"), { status: 400 });
    }

    const result = await authService.loginUserIntoDB({ email, password });
    sendSuccess(res, result, "Login successful", 200);
  } catch (error) {
    next(error);
  }
};

export const authController = { createUser, loginUser };
