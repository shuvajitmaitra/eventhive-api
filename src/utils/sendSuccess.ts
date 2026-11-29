import type { Response } from "express";

export const sendSuccess = <T>(res: Response, data: T, message = "Operation Success!!", statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};
