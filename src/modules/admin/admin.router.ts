import { Router }          from "express";
import { authenticate }    from "@/middleware/authenticate";
import { authorize }       from "@/middleware/authorize";
import { adminController } from "./admin.controller";

const router = Router();

router.use(authenticate, authorize("super_admin"));

// Shop management
router.get   ("/shops",             adminController.getShops);
router.patch ("/shops/:id/approve", adminController.approve);
router.patch ("/shops/:id/reject",  adminController.reject);

// User management
router.get   ("/users",              adminController.getUsers);
router.patch ("/users/:id/role",     adminController.updateUserRole);
router.delete("/users/:id",          adminController.deleteUser);

export default router;
