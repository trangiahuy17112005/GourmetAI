import jwt from "jsonwebtoken";
import RefreshToken from "../models/RefreshToken.js";

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";

const getRefreshTokenSecret = () =>
  process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET;

const isProduction = () => process.env.NODE_ENV === "production";

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: isProduction() ? "none" : "lax",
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

export {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
  getRefreshTokenSecret,
  getRefreshCookieOptions,
  generateAccessToken,
  generateRefreshToken,
  issueSessionTokens,
};
