import { OAuthProvider } from "../providerContract.js";
import { fetchJson } from "../http.js";

const AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const TOKEN_URL = "https://github.com/login/oauth/access_token";
const USER_URL = "https://api.github.com/user";
const USER_EMAILS_URL = "https://api.github.com/user/emails";

const getCredentials = () => ({
  clientId: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
});

class GitHubOAuthProvider extends OAuthProvider {
  constructor() {
    super("github");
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
      scope: "read:user user:email",
      state,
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
        }).toString(),
      },
      "GitHub token exchange"
    );

    if (tokenData?.error || !tokenData?.access_token) {
      throw new Error(
        `GitHub token exchange failed: ${
          tokenData?.error_description || tokenData?.error || "no access_token"
        }`
      );
    }
    return tokenData.access_token;
  }

  async fetchProfile(accessToken) {
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "GourmetAI",
      "X-GitHub-Api-Version": "2022-11-28",
    };

    const profile = await fetchJson(USER_URL, { headers }, "GitHub user request");
    const emails = await fetchJson(USER_EMAILS_URL, { headers }, "GitHub user emails request");

    const primaryEmail = Array.isArray(emails)
      ? emails.find((entry) => entry?.primary === true && entry?.verified === true)
      : null;

    if (!primaryEmail?.email) {
      throw new Error("GitHub account has no primary verified email");
    }

    const email = String(primaryEmail.email).trim().toLowerCase();
    const fallbackName = email.split("@")[0];
    const name =
      String(profile?.name || profile?.login || fallbackName).trim() || fallbackName;
    return { email, name };
  }
}

export default new GitHubOAuthProvider();
