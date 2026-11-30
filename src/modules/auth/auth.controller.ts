import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import { sendSuccess } from "../../utils/sendSuccess";

const createUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.createUserIntoDB(req.body);
    sendSuccess(res, result.rows[0], "User registered successfully!!", 200);
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.loginUserIntoDB(req.body);
    sendSuccess(res, result, "User login successfully", 200);
  } catch (error) {
    next(error);
  }
};

export const authController = { createUser, loginUser };
