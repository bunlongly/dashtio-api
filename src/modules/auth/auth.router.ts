import { Router }        from "express";
import { validate }       from "@/middleware/validate";
import { authenticate }   from "@/middleware/authenticate";
import { authController } from "./auth.controller";
import { loginSchema, registerSchema, firebaseSchema } from "./auth.schema";

const router = Router();

router.post("/register", validate(registerSchema), authController.register);
router.post("/login",    validate(loginSchema),    authController.login);
router.post("/firebase", validate(firebaseSchema), authController.firebaseLogin);
router.get ("/me",       authenticate,             authController.me);

export default router;
