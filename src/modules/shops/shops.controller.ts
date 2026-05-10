import type { Request, Response } from "express";
import { catchAsync }     from "@/lib/catch-async";
import { sendSuccess, sendPaginated } from "@/lib/response";
import { shopsService }   from "./shops.service";
import { feedQuerySchema } from "./shops.schema";
import { AppError } from "@/lib/app-error";

export const shopsController = {
  getFeed: catchAsync(async (req: Request, res: Response) => {
    const query = feedQuerySchema.parse({
      page:     req.query.page,
      limit:    req.query.limit,
      category: req.query.category,
    });
    const { shops, meta } = await shopsService.getFeed(query);
    sendPaginated(res, shops, meta);
  }),

  getById: catchAsync(async (req: Request, res: Response) => {
    const shop = await shopsService.getById(req.params.id as string);
    sendSuccess(res, shop);
  }),

  getMyShop: catchAsync(async (req: Request, res: Response) => {
    const shop = await shopsService.getMyShop(req.user!.userId);
    sendSuccess(res, shop);
  }),

  create: catchAsync(async (req: Request, res: Response) => {
    const shop = await shopsService.create(req.user!.userId, req.body);
    sendSuccess(res, shop, "Shop created successfully. Pending admin approval.", 201);
  }),

  update: catchAsync(async (req: Request, res: Response) => {
    const shop = await shopsService.update(req.params.id as string, req.user!.userId, req.body);
    sendSuccess(res, shop, "Shop updated successfully");
  }),

  uploadImage: catchAsync(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("Image file is required", 400);
    const result = await shopsService.uploadImage(req.params.id as string, req.user!.userId, req.file);
    sendSuccess(res, result, "Logo uploaded successfully");
  }),

  uploadCover: catchAsync(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("Image file is required", 400);
    const result = await shopsService.uploadCover(req.params.id as string, req.user!.userId, req.file);
    sendSuccess(res, result, "Cover image uploaded successfully");
  }),

  // ─── Gallery ──────────────────────────────────────────────────────────────

  getGallery: catchAsync(async (req: Request, res: Response) => {
    const photos = await shopsService.getGallery(req.params.shopId as string);
    sendSuccess(res, photos);
  }),

  addGalleryPhoto: catchAsync(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("Image file is required", 400);
    const photo = await shopsService.addGalleryPhoto(
      req.params.shopId as string,
      req.user!.userId,
      req.file,
      req.body.caption,
    );
    sendSuccess(res, photo, "Photo added to gallery", 201);
  }),

  deleteGalleryPhoto: catchAsync(async (req: Request, res: Response) => {
    await shopsService.deleteGalleryPhoto(
      req.params.photoId as string,
      req.params.shopId  as string,
      req.user!.userId,
    );
    sendSuccess(res, null, "Photo deleted from gallery");
  }),
};
