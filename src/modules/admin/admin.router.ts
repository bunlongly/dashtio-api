import { Router }          from "express";
import { authenticate }    from "@/middleware/authenticate";
import { authorize }       from "@/middleware/authorize";
import { validate }        from "@/middleware/validate";
import { adminController } from "./admin.controller";
import { createDealerSchema, createAdminDealSchema, updateAdminDealSchema, assignUsersSchema } from "./admin.schema";

const router = Router();

router.use(authenticate, authorize("super_admin"));

// ─── Dealer account creation ──────────────────────────────────────────────────
router.post("/users/dealer", validate(createDealerSchema), adminController.createDealer);

// ─── Shop management ──────────────────────────────────────────────────────────
router.get   ("/shops",             adminController.getShops);
router.patch ("/shops/:id/approve", adminController.approve);
router.patch ("/shops/:id/reject",  adminController.reject);

// ─── User management ──────────────────────────────────────────────────────────
router.get   ("/users",              adminController.getUsers);
router.patch ("/users/:id/role",     adminController.updateUserRole);
router.delete("/users/:id",          adminController.deleteUser);

// ─── Deal management (admin-created deals) ────────────────────────────────────
router.get   ("/deals",                          adminController.getDeals);
router.post  ("/deals",          validate(createAdminDealSchema), adminController.createDeal);
router.patch ("/deals/:id",      validate(updateAdminDealSchema), adminController.updateDeal);
router.delete("/deals/:id",                      adminController.deleteDeal);
router.post  ("/deals/:id/users", validate(assignUsersSchema),   adminController.assignUsers);
router.delete("/deals/:id/users/:userId",        adminController.removeUser);

export default router;
