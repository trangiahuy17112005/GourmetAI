import express from "express";
const router = express.Router();
import * as userController from "../controllers/userController.js";
import authMiddleware from "../middleware/auth.js";

// All these routes require authentication
router.use(authMiddleware);

// User profile management routes
router.get("/profile", userController.getProfile);
router.put("/profile", userController.updateProfile);
router.put("/preferences", userController.updatePreferences);
router.put("/change-password", userController.changePassword);
router.delete("/account", userController.deleteAccount);

export default router;
