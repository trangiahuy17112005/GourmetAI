import express from "express";
import * as authController from "../controllers/authController.js";
import * as oauthController from "../controllers/oauthController.js";
import authMiddleware from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  loginSchema,
  registerSchema,
  requestResetSchema,
  confirmResetSchema,
} from "../middleware/schemas/authSchemas.js";

const router = express.Router();
// Public routes
router.post("/signup", validateBody(registerSchema), authController.register);
router.post("/login", validateBody(loginSchema), authController.login);
router.post("/refresh", authController.refreshToken);
router.post("/logout", authController.logout);
router.post(
  "/reset-password",
  validateBody(requestResetSchema),
  authController.requestPasswordReset
);
router.post(
  "/reset-password/confirm",
  validateBody(confirmResetSchema),
  authController.resetPassword
);

// OAuth routes (Google + GitHub)
router.get("/google", oauthController.startGoogle);
router.get("/google/callback", oauthController.googleCallback);
router.get("/github", oauthController.startGithub);
router.get("/github/callback", oauthController.githubCallback);
router.post("/oauth/exchange", oauthController.exchangeOAuthCode);

// Protected routes
router.get("/me", authMiddleware, authController.getCurrentUser);

export default router;
