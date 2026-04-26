import type { Request, Response } from "express";
import { catchAsync }    from "@/lib/catch-async";
import { sendSuccess }   from "@/lib/response";
import { dealsService }  from "./deals.service";
import { AppError }      from "@/lib/app-error";

export const dealsController = {
  getByShop: catchAsync(async (req: Request, res: Response) => {
    const deals = await dealsService.getByShop(req.params.shopId as string);
    sendSuccess(res, deals);
  }),

  getMyDeals: catchAsync(async (req: Request, res: Response) => {
    const deals = await dealsService.getMyDeals(req.user!.userId);
    sendSuccess(res, deals);
  }),

  create: catchAsync(async (req: Request, res: Response) => {
    const deal = await dealsService.create(req.user!.userId, req.body);
    sendSuccess(res, deal, "Deal created successfully", 201);
  }),

  update: catchAsync(async (req: Request, res: Response) => {
    const deal = await dealsService.update(req.params.id as string, req.user!.userId, req.body);
    sendSuccess(res, deal, "Deal updated successfully");
  }),

  delete: catchAsync(async (req: Request, res: Response) => {
    await dealsService.delete(req.params.id as string, req.user!.userId);
    sendSuccess(res, null, "Deal deleted successfully");
  }),

  uploadImage: catchAsync(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("Image file is required", 400);
    const result = await dealsService.uploadImage(req.params.id as string, req.user!.userId, req.file);
    sendSuccess(res, result, "Image uploaded successfully");
  }),
};
