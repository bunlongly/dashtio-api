import type { Request, Response, NextFunction } from "express";
import { verifyToken, type JwtPayload } from "@/lib/jwt";
import { AppError } from "@/lib/app-error";

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(new AppError("Authentication required", 401));
  }

  const token = header.slice(7);

  let payload: JwtPayload;
  try {
    payload = verifyToken(token);
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }

  // Guard: ensure payload has required fields
  if (!payload.userId || !payload.role) {
    return next(new AppError("Invalid token payload", 401));
  }

  req.user = { userId: payload.userId, role: payload.role as any };
  next();
};
