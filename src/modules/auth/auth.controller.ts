import type { Request, Response } from "express";
import { catchAsync }   from "@/lib/catch-async";
import { sendSuccess }  from "@/lib/response";
import { authService }  from "./auth.service";

export const authController = {
  register: catchAsync(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    sendSuccess(res, result, "Account created successfully", 201);
  }),

  login: catchAsync(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    sendSuccess(res, result, "Login successful");
  }),

  firebaseLogin: catchAsync(async (req: Request, res: Response) => {
    const result = await authService.firebaseLogin(req.body.idToken);
    sendSuccess(res, result, "Login successful");
  }),

  me: catchAsync(async (req: Request, res: Response) => {
    const user = await authService.me(req.user!.userId);
    sendSuccess(res, user);
  }),
};
