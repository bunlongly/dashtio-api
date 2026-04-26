import type { Response } from "express";

export interface ApiMeta {
  total:      number;
  page:       number;
  limit:      number;
  totalPages: number;
}

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = "Success",
  status  = 200
) => res.status(status).json({ success: true, data, message });

export const sendPaginated = <T>(
  res: Response,
  data: T[],
  meta: ApiMeta,
  status = 200
) => res.status(status).json({ success: true, data, meta });

export const sendError = (
  res: Response,
  message: string,
  status = 500
) => res.status(status).json({ success: false, message });
