import express from "express";
const router = express.Router();
import * as userController from "../controllers/userController.js";
import authMiddleware from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { changePasswordSchema } from "../middleware/schemas/authSchemas.js";
import {
	updatePreferencesSchema,
	updateProfileSchema,
} from "../middleware/schemas/userSchemas.js";

// All these routes require authentication
router.use(authMiddleware);

// User profile management routes
router.post("/presence/heartbeat", userController.presenceHeartbeat);
router.get("/profile", userController.getProfile);
router.put("/profile", validateBody(updateProfileSchema), userController.updateProfile);
router.put("/preferences", validateBody(updatePreferencesSchema), userController.updatePreferences);
router.put("/change-password", validateBody(changePasswordSchema), userController.changePassword);
router.put("/password", validateBody(changePasswordSchema), userController.changePassword);
router.delete("/account", userController.deleteAccount);

export default router;
