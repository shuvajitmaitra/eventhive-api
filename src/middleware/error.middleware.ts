import type { NextFunction, Request, Response } from "express";

const globalErrorHandler = (err: any, _req: Request, res: Response, next: NextFunction) => {
  let statusCode = err.status || 500;
  let message = err.message || "Internal Server Error";
  let formattedError: { field: string; message: string }[] = [];

  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = "Invalid data provided";
    formattedError = Object.values(err.errors).map((val: any) => ({
      field: val.path,
      message: val.message,
    }));
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(formattedError.length > 0 && { errors: formattedError }),
  });
};

export default globalErrorHandler;
