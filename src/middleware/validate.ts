import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "@/lib/app-error";

export const validate =
  (schema: ZodSchema) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      // Support both Zod v3 (.errors) and v4 (.issues)
      const issues = (result.error as any).issues ?? (result.error as any).errors ?? [];
      const message = issues.map((e: any) => e.message).join(", ");
      return next(new AppError(message || "Validation failed", 400));
    }
    req.body = result.data;
    next();
  };
