import crypto from "crypto";

export const htmlToText = (html) =>
  (html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// RFC 2047 encode non-ASCII header values (e.g. Vietnamese subject lines).
export const encodeHeaderValue = (value) => {
  const str = String(value || "");
  if (/^[\x20-\x7E]*$/.test(str)) return str;
  return `=?UTF-8?B?${Buffer.from(str, "utf8").toString("base64")}?=`;
};

// Build a multipart/alternative MIME message and return it base64url encoded,
// which is the exact format the Gmail API expects in the `raw` field.
export const buildGmailRawMessage = ({ from, to, subject, html, text }) => {
  const boundary = `gourmetai-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const textBody = text || htmlToText(html);
  const fromEmail = (from.match(/<([^>]+)>/)?.[1] || from).trim();
  const fromDomain = fromEmail.includes("@") ? fromEmail.split("@")[1] : "localhost";
  const lines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeHeaderValue(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${fromDomain}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(textBody, "utf8").toString("base64"),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(html || "", "utf8").toString("base64"),
    `--${boundary}--`,
    "",
  ];

  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
};
