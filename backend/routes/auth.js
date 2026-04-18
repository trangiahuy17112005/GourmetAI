import express from "express";
import * as authController from "../controllers/authController.js";
import authMiddleware from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../middleware/schemas/authSchemas.js";

const router = express.Router();
// Public routes
router.post("/signup", validateBody(registerSchema), authController.register);
router.post("/login", validateBody(loginSchema), authController.login);
router.post("/refresh", authController.refreshToken);
router.post("/logout", authController.logout);
router.post("/reset-password", authController.requestPasswordReset);
router.post("/reset-password/confirm", authController.resetPassword);

// Protected routes
router.get("/me", authMiddleware, authController.getCurrentUser);

export default router;
