import { buildGmailRawMessage } from "../mime.js";

const GMAIL_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GMAIL_SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

// Cache the short-lived OAuth access token so every email does not trigger a
// token exchange. Refresh tokens themselves do not expire unless revoked.
let gmailAccessToken = null;
let gmailAccessTokenExpiresAt = 0;

export const resetGmailTokenCache = () => {
  gmailAccessToken = null;
  gmailAccessTokenExpiresAt = 0;
};

const getGmailAccessToken = async () => {
  if (gmailAccessToken && Date.now() < gmailAccessTokenExpiresAt - 60_000) {
    return gmailAccessToken;
  }

  const response = await fetch(GMAIL_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Gmail OAuth token request failed (${response.status}): ${body.slice(0, 300)}`
    );
  }

  const data = await response.json();
  if (!data.access_token) {
    throw new Error("Gmail OAuth token response did not include access_token");
  }

  gmailAccessToken = data.access_token;
  gmailAccessTokenExpiresAt = Date.now() + Number(data.expires_in || 3600) * 1000;
  return gmailAccessToken;
};

// Send via Gmail API using the OAuth refresh token (scope: gmail.send).
const sendViaGmailApi = async ({ to, subject, html, text }) => {
  const accessToken = await getGmailAccessToken();
  const from =
    process.env.EMAIL_FROM || process.env.GMAIL_USER || process.env.EMAIL_USER;

  if (!from) {
    throw new Error("EMAIL_FROM, GMAIL_USER, or EMAIL_USER is required for Gmail API");
  }

  const raw = buildGmailRawMessage({ from, to, subject, html, text });

  const response = await fetch(GMAIL_SEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Gmail API send failed (${response.status}): ${body.slice(0, 300)}`);
  }

  const data = await response.json().catch(() => ({}));
  return data.id || "sent";
};

export const gmailApiProvider = {
  key: "gmail-api",
  isConfigured: () =>
    Boolean(
      process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_SECRET &&
        process.env.GMAIL_REFRESH_TOKEN
    ),
  send: async ({ to, subject, html, text }) => {
    const messageId = await sendViaGmailApi({ to, subject, html, text });
    return { provider: "gmail-api", messageId };
  },
};

export default gmailApiProvider;
