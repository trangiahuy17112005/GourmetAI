import User from "../models/User.js";
import UserPreference from "../models/UserPreference.js";

/**
 * Get user profile information
 */
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    let preferences = await UserPreference.findByUserId(req.user.id);

    res.json({
      success: true,
      data: {
        user,
        preferences,
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);
    next(error);
  }
};

export const presenceHeartbeat = async (req, res, next) => {
  try {
    const presence = await User.recordPresenceHeartbeat(req.user.id);
    if (!presence) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({
      success: true,
      data: { last_seen_at: presence.last_seen_at },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Update user profile information
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, email, bio } = req.body;

    const user = await User.update(req.user.id, { name, email, bio });

    res.json({
      success: true,
      message: "Profile updated successfully",
      data: { user },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    next(error);
  }
};

/**
 * Update user preferences
 */
export const updatePreferences = async (req, res, next) => {
  try {
    const preferences = await UserPreference.upsert(req.user.id, req.body);

    res.json({
      success: true,
      message: "Preferences updated successfully",
      data: { preferences },
    });
  } catch (error) {
    console.error("Update preferences error:", error);
    next(error);
  }
};

/**
 * Change password
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide current and new password",
      });
    }

    // Validate current password
    const user = await User.findByEmail(req.user.email);
    const isValid = await User.verifyPassword(
      currentPassword,
      user.password_hash,
    );

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Update password
    await User.updatePassword(req.user.id, newPassword);

    res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    next(error);
  }
};

/**
 * Delete account
 */
export const deleteAccount = async (req, res, next) => {
  try {
    await User.delete(req.user.id);

    res.json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    console.error("Delete account error:", error);
    next(error);
  }
};
