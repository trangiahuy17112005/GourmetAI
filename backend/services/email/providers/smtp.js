import nodemailer from "nodemailer";

export const hasSmtpConfig = () =>
  Boolean(
    process.env.EMAIL_HOST &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASSWORD &&
      process.env.EMAIL_PASSWORD !== "your-gmail-app-password"
  );

// Short timeouts so a blocked SMTP port (e.g. Render free tier) fails fast
// instead of hanging for the nodemailer default of 2 minutes.
const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || "587"),
    secure: process.env.EMAIL_PORT === "465",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

export const smtpProvider = {
  key: "smtp",
  isConfigured: hasSmtpConfig,
  send: async ({ to, subject, html, text }) => {
    if (!hasSmtpConfig()) {
      throw new Error("SMTP is not configured");
    }
    const info = await createTransporter().sendMail({
      from: process.env.EMAIL_FROM || "GourmetAI <noreply@gourmetai.com>",
      to,
      subject,
      html,
      text,
    });
    return { provider: "smtp", messageId: info.messageId };
  },
};

export default smtpProvider;
