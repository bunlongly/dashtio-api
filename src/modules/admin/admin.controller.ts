import type { Request, Response } from "express";
import { catchAsync }    from "@/lib/catch-async";
import { sendSuccess, sendPaginated } from "@/lib/response";
import { adminService }  from "./admin.service";
import type { ShopStatus, UserRole } from "@prisma/client";

export const adminController = {
  // ─── Dealers ────────────────────────────────────────────────────────────

  createDealer: catchAsync(async (req: Request, res: Response) => {
    const dealer = await adminService.createDealer(req.body);
    sendSuccess(res, dealer, "Dealer account created", 201);
  }),

  // ─── Shops ──────────────────────────────────────────────────────────────

  getShops: catchAsync(async (req: Request, res: Response) => {
    const status = req.query.status as ShopStatus | undefined;
    const page   = Number(req.query.page)  || 1;
    const limit  = Number(req.query.limit) || 20;
    const { shops, meta } = await adminService.getShops(status, page, limit);
    sendPaginated(res, shops, meta);
  }),

  approve: catchAsync(async (req: Request, res: Response) => {
    const shop = await adminService.setStatus(req.params.id as string, "approved");
    sendSuccess(res, shop, "Shop approved");
  }),

  reject: catchAsync(async (req: Request, res: Response) => {
    const shop = await adminService.setStatus(req.params.id as string, "rejected");
    sendSuccess(res, shop, "Shop rejected");
  }),

  // ─── Users ──────────────────────────────────────────────────────────────

  getUsers: catchAsync(async (req: Request, res: Response) => {
    const page   = Number(req.query.page)  || 1;
    const limit  = Number(req.query.limit) || 20;
    const search = req.query.search as string | undefined;
    const { users, meta } = await adminService.getUsers(page, limit, search);
    sendPaginated(res, users, meta);
  }),

  updateUserRole: catchAsync(async (req: Request, res: Response) => {
    const role = req.body.role as UserRole;
    const user = await adminService.updateUserRole(req.params.id as string, role);
    sendSuccess(res, user, "User role updated");
  }),

  deleteUser: catchAsync(async (req: Request, res: Response) => {
    await adminService.deleteUser(req.params.id as string);
    sendSuccess(res, null, "User deleted");
  }),

  // ─── Admin deals ────────────────────────────────────────────────────────

  getDeals: catchAsync(async (req: Request, res: Response) => {
    const page  = Number(req.query.page)  || 1;
    const limit = Number(req.query.limit) || 20;
    const { deals, meta } = await adminService.getDeals(page, limit);
    sendPaginated(res, deals, meta);
  }),

  createDeal: catchAsync(async (req: Request, res: Response) => {
    const deal = await adminService.createDeal(req.user!.userId, req.body);
    sendSuccess(res, deal, "Deal created successfully", 201);
  }),

  updateDeal: catchAsync(async (req: Request, res: Response) => {
    const deal = await adminService.updateDeal(req.params.id as string, req.body);
    sendSuccess(res, deal, "Deal updated successfully");
  }),

  deleteDeal: catchAsync(async (req: Request, res: Response) => {
    await adminService.deleteDeal(req.params.id as string);
    sendSuccess(res, null, "Deal deleted successfully");
  }),

  assignUsers: catchAsync(async (req: Request, res: Response) => {
    const deal = await adminService.assignUsers(req.params.id as string, req.body);
    sendSuccess(res, deal, "Users assigned to deal");
  }),

  removeUser: catchAsync(async (req: Request, res: Response) => {
    await adminService.removeUser(req.params.id as string, req.params.userId as string);
    sendSuccess(res, null, "User removed from deal");
  }),
};
