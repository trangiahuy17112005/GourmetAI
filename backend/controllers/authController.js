import User from "../models/User.js";
import UserPreference from "../models/UserPreference.js";
import RefreshToken from "../models/RefreshToken.js";
import jwt from "jsonwebtoken";
import {
  requestPasswordReset as requestPasswordResetService,
  confirmPasswordReset,
} from "../services/auth/passwordResetService.js";
import {
  getRefreshTokenSecret,
  getRefreshCookieOptions,
  issueSessionTokens,
} from "../services/tokenService.js";

/**
 * Register a new user
 */
export const register = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: "Please provide email, password, and name",
      });
    }

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "A user already exists with this email",
      });
    }

    // Create user
    const user = await User.create({ email, password, name });

    // Create default preferences
    await UserPreference.upsert(user.id, {
      dietary_restrictions: [],
      allergies: [],
      preferred_cuisines: [],
      default_servings: 4,
      measurement_unit: "metric",
    });

    // Generate token pair
    const token = await issueSessionTokens(req, res, user);

    res.status(201).json({
      success: true,
      message: "User registration successful",
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        token,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    next(error);
  }
};

/**
 * User login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid login credentials",
      });
    }

    // Validate password
    const isPasswordValid = await User.verifyPassword(
      password,
      user.password_hash,
    );
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid login credentials",
      });
    }

    // Generate token pair
    const token = await issueSessionTokens(req, res, user);

    res.json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        token,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    next(error);
  }
};

/**
 * Get current user info
 */
export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      data: { user },
    });
  } catch (error) {
    console.error("Get user info error:", error);
    next(error);
  }
};

/**
 * Refresh access token
 */
export const refreshToken = async (req, res, next) => {
  try {
    const refreshTokenFromCookie = req.cookies?.refreshToken;
    const refreshTokenFromBody = req.body?.refreshToken;
    const providedToken = refreshTokenFromCookie || refreshTokenFromBody;

    if (!providedToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token is required",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(providedToken, getRefreshTokenSecret());
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token",
      });
    }

    if (decoded.type !== "refresh") {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token type",
      });
    }

    const tokenRecord = await RefreshToken.findValidToken(decoded.id, providedToken);
    if (!tokenRecord) {
      return res.status(401).json({
        success: false,
        message: "Refresh token has expired or was revoked",
      });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    await RefreshToken.revokeByToken(decoded.id, providedToken);
    const token = await issueSessionTokens(req, res, user);

    return res.json({
      success: true,
      message: "Token refreshed",
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        token,
      },
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    next(error);
  }
};

/**
 * Logout user and revoke refresh token
 */
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;

    if (token) {
      try {
        const decoded = jwt.verify(token, getRefreshTokenSecret());
        if (decoded?.id) {
          await RefreshToken.revokeByToken(decoded.id, token);
        }
      } catch {
        // ignore token parsing errors on logout
      }
    }

    res.clearCookie("refreshToken", getRefreshCookieOptions());

    return res.json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    console.error("Logout error:", error);
    next(error);
  }
};

/**
 * Request password reset (sends email with reset link)
 */
export const requestPasswordReset = async (req, res, next) => {
  try {
    await requestPasswordResetService({ email: req.body.email });

    // Same response whether the email exists or not (avoid account enumeration).
    return res.json({
      success: true,
      message:
        "If an account exists with this email, a password reset link has been sent",
    });
  } catch (error) {
    console.error("Password reset request error:", error);
    next(error);
  }
};

/**
 * Reset password with token
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    const result = await confirmPasswordReset({ token, newPassword });

    if (!result.ok) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    return res.json({
      success: true,
      message: "Password reset successful. You can now login with your new password.",
    });
  } catch (error) {
    console.error("Password reset error:", error);
    next(error);
  }
};
