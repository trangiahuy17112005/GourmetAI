import User from "../models/User.js";
import { issueSessionTokens } from "../services/tokenService.js";
import { getBackendUrl, getFrontendUrl } from "../config/appUrls.js";
import { getProvider } from "../services/oauth/registry.js";
import { issueState, verifyState } from "../services/oauth/stateService.js";
import {
  findOrCreateOAuthUser,
  issueExchangeCode,
  verifyExchangeCode,
} from "../services/oauth/oauthService.js";

const callbackRedirectUri = (providerKey) =>
  `${getBackendUrl()}/api/auth/${providerKey}/callback`;

const redirectToLogin = (res) => res.redirect(`${getFrontendUrl()}/login`);

const redirectToLoginError = (res) =>
  res.redirect(`${getFrontendUrl()}/login?oauth=error`);

const redirectWithExchangeCode = (res, user) => {
  const callbackUrl = new URL("/auth/callback", `${getFrontendUrl()}/`);
  callbackUrl.searchParams.set("code", issueExchangeCode(user));
  return res.redirect(callbackUrl.toString());
};

/**
 * Start OAuth: validate provider config, set the one-time state cookie and
 * redirect to the provider's authorize URL.
 */
const createStartHandler = (providerKey) => (req, res) => {
  try {
    const provider = getProvider(providerKey);
    if (!provider.isConfigured()) {
      console.error(`${providerKey} OAuth is not configured`);
      return redirectToLoginError(res);
    }

    const state = issueState(res, providerKey);
    const authUrl = provider.buildAuthUrl({
      state,
      redirectUri: callbackRedirectUri(providerKey),
    });
    return res.redirect(authUrl);
  } catch (error) {
    console.error(`Failed to start ${providerKey} OAuth:`, error?.message || error);
    return redirectToLoginError(res);
  }
};

/**
 * Provider callback: verify state, exchange the authorization code for a
 * profile, find/create the user and redirect to the frontend with a
 * single-use exchange code.
 */
const createCallbackHandler = (providerKey) => async (req, res) => {
  try {
    if (!verifyState(req, res, providerKey)) {
      console.error(`${providerKey} OAuth state validation failed`);
      return redirectToLoginError(res);
    }

    if (req.query.error === "access_denied") {
      return redirectToLogin(res);
    }

    if (req.query.error || typeof req.query.code !== "string" || !req.query.code) {
      console.error(
        `${providerKey} OAuth was cancelled or returned no code:`,
        req.query.error || "missing code"
      );
      return redirectToLoginError(res);
    }

    const provider = getProvider(providerKey);
    if (!provider.isConfigured()) {
      console.error(`${providerKey} OAuth is not configured`);
      return redirectToLoginError(res);
    }

    const accessToken = await provider.exchangeCode({
      code: req.query.code,
      redirectUri: callbackRedirectUri(providerKey),
    });
    const profile = await provider.fetchProfile(accessToken);
    const user = await findOrCreateOAuthUser(profile);

    return redirectWithExchangeCode(res, user);
  } catch (error) {
    console.error(`${providerKey} OAuth callback error:`, error?.message || error);
    return redirectToLoginError(res);
  }
};

export const startGoogle = createStartHandler("google");
export const startGithub = createStartHandler("github");
export const googleCallback = createCallbackHandler("google");
export const githubCallback = createCallbackHandler("github");

/**
 * Exchange the short-lived OAuth code for app session tokens.
 */
export const exchangeOAuthCode = async (req, res, next) => {
  try {
    const { code } = req.body || {};

    if (!code || typeof code !== "string") {
      return res.status(400).json({
        success: false,
        message: "OAuth exchange code is required",
      });
    }

    const decoded = verifyExchangeCode(code);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired OAuth exchange code",
      });
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    const token = await issueSessionTokens(req, res, user);

    return res.json({
      success: true,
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
    console.error("OAuth code exchange error:", error?.message || error);
    next(error);
  }
};
