import type { Request, Response } from "express";
import { catchAsync }  from "@/lib/catch-async";
import { sendSuccess } from "@/lib/response";
import { menuService } from "./menu.service";
import { AppError }    from "@/lib/app-error";

export const menuController = {
  // ─── Categories ───────────────────────────────────────────────────────────

  getCategories: catchAsync(async (req: Request, res: Response) => {
    const cats = await menuService.getCategories(req.params.shopId as string);
    sendSuccess(res, cats);
  }),

  createCategory: catchAsync(async (req: Request, res: Response) => {
    const cat = await menuService.createCategory(req.params.shopId as string, req.user!.userId, req.body);
    sendSuccess(res, cat, "Category created", 201);
  }),

  updateCategory: catchAsync(async (req: Request, res: Response) => {
    const cat = await menuService.updateCategory(
      req.params.catId  as string,
      req.params.shopId as string,
      req.user!.userId,
      req.body,
    );
    sendSuccess(res, cat, "Category updated");
  }),

  deleteCategory: catchAsync(async (req: Request, res: Response) => {
    await menuService.deleteCategory(
      req.params.catId  as string,
      req.params.shopId as string,
      req.user!.userId,
    );
    sendSuccess(res, null, "Category deleted");
  }),

  // ─── Items ────────────────────────────────────────────────────────────────

  getItems: catchAsync(async (req: Request, res: Response) => {
    const items = await menuService.getItems(req.params.shopId as string);
    sendSuccess(res, items);
  }),

  createItem: catchAsync(async (req: Request, res: Response) => {
    const item = await menuService.createItem(req.params.shopId as string, req.user!.userId, req.body);
    sendSuccess(res, item, "Menu item created", 201);
  }),

  updateItem: catchAsync(async (req: Request, res: Response) => {
    const item = await menuService.updateItem(
      req.params.itemId as string,
      req.params.shopId as string,
      req.user!.userId,
      req.body,
    );
    sendSuccess(res, item, "Menu item updated");
  }),

  deleteItem: catchAsync(async (req: Request, res: Response) => {
    await menuService.deleteItem(
      req.params.itemId as string,
      req.params.shopId as string,
      req.user!.userId,
    );
    sendSuccess(res, null, "Menu item deleted");
  }),

  uploadItemImage: catchAsync(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("Image file is required", 400);
    const item = await menuService.uploadItemImage(
      req.params.itemId as string,
      req.params.shopId as string,
      req.user!.userId,
      req.file,
    );
    sendSuccess(res, item, "Item image uploaded");
  }),
};
