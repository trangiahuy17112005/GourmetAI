import { OAuthProvider } from "../providerContract.js";
import { fetchJson } from "../http.js";

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

const getCredentials = () => ({
  clientId: process.env.GOOGLE_OAUTH_CLIENT_ID || process.env.GOOGLE_CLIENT_ID,
  clientSecret:
    process.env.GOOGLE_OAUTH_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET,
});

class GoogleOAuthProvider extends OAuthProvider {
  constructor() {
    super("google");
  }

  isConfigured() {
    const { clientId, clientSecret } = getCredentials();
    return Boolean(clientId && clientSecret);
  }

  buildAuthUrl({ state, redirectUri }) {
    const { clientId } = getCredentials();
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });
    return `${AUTHORIZE_URL}?${params.toString()}`;
  }

  async exchangeCode({ code, redirectUri }) {
    const { clientId, clientSecret } = getCredentials();
    const tokenData = await fetchJson(
      TOKEN_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }).toString(),
      },
      "Google token exchange"
    );

    if (!tokenData?.access_token) {
      throw new Error("Google token exchange returned no access_token");
    }
    return tokenData.access_token;
  }

  async fetchProfile(accessToken) {
    const profile = await fetchJson(
      USERINFO_URL,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
      },
      "Google userinfo"
    );

    if (profile?.email_verified !== true || !profile?.email) {
      throw new Error("Google account email is not verified");
    }

    const email = String(profile.email).trim().toLowerCase();
    const fallbackName = email.split("@")[0];
    const name = String(profile.name || fallbackName).trim() || fallbackName;
    return { email, name };
  }
}

export default new GoogleOAuthProvider();
