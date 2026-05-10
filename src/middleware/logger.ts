import morgan from "morgan";
import type { Request, Response } from "express";
import { env } from "@/config/env";

// ─── Custom tokens ────────────────────────────────────────────────────────────

morgan.token("method-colored", (req: Request) => {
  const colors: Record<string, string> = {
    GET:    "\x1b[32m", // green
    POST:   "\x1b[34m", // blue
    PATCH:  "\x1b[33m", // yellow
    PUT:    "\x1b[35m", // magenta
    DELETE: "\x1b[31m", // red
  };
  const color = colors[req.method] ?? "\x1b[0m";
  return `${color}${req.method}\x1b[0m`;
});

morgan.token("status-colored", (_req: Request, res: Response) => {
  const s = res.statusCode;
  if (s >= 500) return `\x1b[31m${s}\x1b[0m`; // red
  if (s >= 400) return `\x1b[33m${s}\x1b[0m`; // yellow
  if (s >= 300) return `\x1b[36m${s}\x1b[0m`; // cyan
  return `\x1b[32m${s}\x1b[0m`;               // green
});

// ─── Formats ──────────────────────────────────────────────────────────────────

// Development: colorized, human-readable
//   POST /api/auth/login 200 12ms 128b [::1]
const devFormat = ":method-colored :url :status-colored :response-time ms :res[content-length]b [:remote-addr]";

// Production: machine-readable, log-aggregator friendly (no ANSI codes)
//   ::1 - POST /api/auth/login 200 12ms 128b "Mozilla/5.0 ..."
const prodFormat = ':remote-addr - :method :url :status :response-time ms :res[content-length]b ":user-agent"';

export const requestLogger = morgan(
  env.NODE_ENV === "production" ? prodFormat : devFormat,
);
