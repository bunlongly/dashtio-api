import type { Request, Response } from "express";
import { catchAsync }   from "@/lib/catch-async";
import { sendSuccess }  from "@/lib/response";
import { staffService } from "./staff.service";
import { addStaffSchema, updateStaffRoleSchema } from "./staff.schema";

export const staffController = {
  list: catchAsync(async (req: Request, res: Response) => {
    const staff = await staffService.list(req.params.shopId as string);
    sendSuccess(res, staff);
  }),

  add: catchAsync(async (req: Request, res: Response) => {
    const input = addStaffSchema.parse(req.body);
    const result = await staffService.add(req.params.shopId as string, input);
    sendSuccess(res, result, "Staff member added successfully", 201);
  }),

  updateRole: catchAsync(async (req: Request, res: Response) => {
    const input = updateStaffRoleSchema.parse(req.body);
    const result = await staffService.updateRole(
      req.params.shopId as string,
      req.params.staffId as string,
      input
    );
    sendSuccess(res, result, "Staff role updated");
  }),

  remove: catchAsync(async (req: Request, res: Response) => {
    await staffService.remove(req.params.shopId as string, req.params.staffId as string);
    sendSuccess(res, null, "Staff member removed");
  }),
};
