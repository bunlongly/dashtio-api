import type { Request, Response, NextFunction } from "express";
import { AppError } from "@/lib/app-error";
import { sendError } from "@/lib/response";
import { Prisma } from "@prisma/client";

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  // Already sent a response
  if (res.headersSent) return;

  // ── Operational (known) errors ──────────────────────────────────────
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode);
    return;
  }

  if (err instanceof Error) {
    // Prisma – unique constraint
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        sendError(res, "A record with that value already exists", 409);
        return;
      }
      if (err.code === "P2025") {
        sendError(res, "Record not found", 404);
        return;
      }
      sendError(res, "Database error", 500);
      return;
    }

    // Prisma – validation error (bad data shape)
    if (err instanceof Prisma.PrismaClientValidationError) {
      sendError(res, "Invalid data provided", 400);
      return;
    }

    // JWT errors
    if (err.name === "JsonWebTokenError") {
      sendError(res, "Invalid token", 401);
      return;
    }
    if (err.name === "TokenExpiredError") {
      sendError(res, "Token has expired. Please sign in again.", 401);
      return;
    }

    // Multer errors
    if (err.name === "MulterError") {
      const multerMsg = (err as any).code === "LIMIT_FILE_SIZE"
        ? "File too large. Maximum size is 5MB."
        : "File upload error";
      sendError(res, multerMsg, 400);
      return;
    }

    // SyntaxError – malformed JSON body
    if (err instanceof SyntaxError && "body" in err) {
      sendError(res, "Invalid JSON in request body", 400);
      return;
    }
  }

  // ── Unexpected errors ────────────────────────────────────────────────
  console.error("[Unhandled Error]", err);
  sendError(res, "An unexpected error occurred. Please try again later.", 500);
};
