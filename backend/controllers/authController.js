import User from "../models/User.js";
import UserPreference from "../models/UserPreference.js";
import jwt from "jsonwebtoken";
import { seedCommonPantryForUser } from "../utils/seedCommonPantry.js";
import RefreshToken from "../models/RefreshToken.js";
import { sendPasswordResetEmail, generateResetToken } from "../utils/email.js";

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";

const getRefreshTokenSecret = () => process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET;
const isProduction = process.env.NODE_ENV === "production";

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/api/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

// Generate JWT token
const generateAccessToken = (user) => {
  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  });
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, type: "refresh" },
    getRefreshTokenSecret(),
    { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
  );
};

const issueSessionTokens = async (req, res, user) => {
  const token = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  const decodedRefresh = jwt.verify(refreshToken, getRefreshTokenSecret());

  await RefreshToken.create({
    userId: user.id,
    token: refreshToken,
    expiresAt: new Date(decodedRefresh.exp * 1000),
    userAgent: req.headers["user-agent"] || null,
    ipAddress: req.ip || null,
  });

  res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

  return token;
};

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

    // Give every new account the same default pantry baseline.
    await seedCommonPantryForUser(user.id);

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
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide email",
      });
    }

    const user = await User.findByEmail(email);

    // Always return success message for security (don't reveal if email exists)
    if (user) {
      // Generate reset token
      const resetToken = generateResetToken();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // Store token in database
      await User.storeResetToken(email, resetToken, expiresAt);

      // Send email
      try {
        await sendPasswordResetEmail(email, resetToken, user.name);
      } catch (emailError) {
        console.error('Failed to send reset email:', emailError?.message || emailError);

        // Invalidate the token since the user never received it
        await User.clearResetToken(user.id).catch(() => {});

        return res.status(502).json({
          success: false,
          message: "Unable to send password reset email. Please try again later.",
        });
      }
    }

    // Keep the same response for unknown emails to avoid account enumeration
    res.json({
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

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide token and new password",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    // Find user by token
    const user = await User.findByResetToken(token);

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    // Update password
    await User.updatePassword(user.id, newPassword);

    // Clear reset token
    await User.clearResetToken(user.id);

    res.json({
      success: true,
      message: "Password reset successful. You can now login with your new password.",
    });
  } catch (error) {
    console.error("Password reset error:", error);
    next(error);
  }
};
