import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "@/config/env";
import { errorHandler } from "@/middleware/error-handler";
import { sendError } from "@/lib/response";

import authRouter  from "@/modules/auth/auth.router";
import shopsRouter from "@/modules/shops/shops.router";
import dealsRouter from "@/modules/deals/deals.router";
import adminRouter from "@/modules/admin/admin.router";
import compression from "compression";
import { requestLogger } from "@/middleware/logger";

const app = express();

// ─── Security ───────────────────────────────────────────────────────────────
app.use(helmet());
app.use(compression());
if (env.NODE_ENV !== "test") app.use(requestLogger);
app.use(
  cors({
    origin:      env.CORS_ORIGIN,
    credentials: true,
    methods:     ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── Rate limiting ───────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max:      100,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { success: false, message: "Too many requests, please try again later." },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      10,
  message:  { success: false, message: "Too many login attempts, please try again later." },
});

app.use("/api", limiter);
app.use("/api/auth/login",    authLimiter);
app.use("/api/auth/register", authLimiter);

// ─── Static files (local dev uploads) ────────────────────────────────────────
app.use("/uploads", express.static("public/uploads"));

// ─── Body parsing ────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ─── Health check ────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok", env: env.NODE_ENV } });
});

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use("/api/auth",  authRouter);
app.use("/api/shops", shopsRouter);   // includes /:shopId/deals via sub-router
app.use("/api/deals", dealsRouter);
app.use("/api/admin", adminRouter);

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  sendError(res, "Route not found", 404);
});

// ─── Global error handler ────────────────────────────────────────────────────
app.use(errorHandler);

export default app;
