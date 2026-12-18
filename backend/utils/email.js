import nodemailer from 'nodemailer';
import crypto from 'crypto';

const GMAIL_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

// Cache the short-lived OAuth access token so every email does not trigger a
// token exchange. Refresh tokens themselves do not expire unless revoked.
let gmailAccessToken = null;
let gmailAccessTokenExpiresAt = 0;

const isGmailApiConfigured = () =>
  Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GMAIL_REFRESH_TOKEN
  );

const hasSmtpConfig = () =>
  Boolean(
    process.env.EMAIL_HOST &&
    process.env.EMAIL_USER &&
    process.env.EMAIL_PASSWORD &&
    process.env.EMAIL_PASSWORD !== 'your-gmail-app-password'
  );

// Create nodemailer transporter (used as fallback when Gmail API is NOT configured)
const createTransporter = () => {
  if (!hasSmtpConfig()) {
    console.warn('⚠️  Email service not configured properly. Emails will be logged to console.');
    console.warn('📝 To enable email:');
    console.warn('   1. Go to: https://myaccount.google.com/apppasswords');
    console.warn('   2. Generate App Password (16 characters)');
    console.warn('   3. Update EMAIL_PASSWORD in .env file');
    console.warn('   4. Restart backend server\n');
    return null;
  }

  // For development and production
  // Short timeouts so a blocked SMTP port (e.g. Render free tier) fails fast
  // instead of hanging for the nodemailer default of 2 minutes.
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_PORT === '465',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
};

const htmlToText = (html) =>
  (html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// RFC 2047 encode non-ASCII header values (e.g. Vietnamese subject lines).
const encodeHeaderValue = (value) => {
  const str = String(value || '');
  if (/^[\x20-\x7E]*$/.test(str)) return str;
  return `=?UTF-8?B?${Buffer.from(str, 'utf8').toString('base64')}?=`;
};

// Build a multipart/alternative MIME message and return it base64url encoded,
// which is the exact format the Gmail API expects in the `raw` field.
const buildGmailRawMessage = ({ from, to, subject, html, text }) => {
  const boundary = `gourmetai-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const textBody = text || htmlToText(html);
  const fromEmail = (from.match(/<([^>]+)>/)?.[1] || from).trim();
  const fromDomain = fromEmail.includes('@') ? fromEmail.split('@')[1] : 'localhost';
  const lines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeHeaderValue(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${fromDomain}>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(textBody, 'utf8').toString('base64'),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(html || '', 'utf8').toString('base64'),
    `--${boundary}--`,
    ''
  ];

  return Buffer.from(lines.join('\r\n'), 'utf8').toString('base64url');
};

const getGmailAccessToken = async () => {
  if (gmailAccessToken && Date.now() < gmailAccessTokenExpiresAt - 60_000) {
    return gmailAccessToken;
  }

  const response = await fetch(GMAIL_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN,
      grant_type: 'refresh_token'
    })
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Gmail OAuth token request failed (${response.status}): ${body.slice(0, 300)}`);
  }

  const data = await response.json();
  if (!data.access_token) {
    throw new Error('Gmail OAuth token response did not include access_token');
  }

  gmailAccessToken = data.access_token;
  gmailAccessTokenExpiresAt = Date.now() + Number(data.expires_in || 3600) * 1000;
  return gmailAccessToken;
};

// Send via Gmail API using the OAuth refresh token (scope: gmail.send).
const sendViaGmailApi = async ({ to, subject, html, text }) => {
  const accessToken = await getGmailAccessToken();
  const from =
    process.env.EMAIL_FROM ||
    process.env.GMAIL_USER ||
    process.env.EMAIL_USER;

  if (!from) {
    throw new Error('EMAIL_FROM, GMAIL_USER, or EMAIL_USER is required for Gmail API');
  }

  const raw = buildGmailRawMessage({ from, to, subject, html, text });

  const response = await fetch(GMAIL_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw })
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Gmail API send failed (${response.status}): ${body.slice(0, 300)}`);
  }

  const data = await response.json().catch(() => ({}));
  return data.id || 'sent';
};

// Pick provider: Gmail API (preferred) -> SMTP -> console.
// If Gmail API is configured but fails, fall back to SMTP when configured;
// if there is no fallback, surface the error instead of silently pretending
// the email was logged.
const sendMail = async ({ to, subject, html, text }) => {
  if (isGmailApiConfigured()) {
    try {
      const messageId = await sendViaGmailApi({ to, subject, html, text });
      return { provider: 'gmail-api', messageId };
    } catch (error) {
      console.error('❌ Gmail API send failed:', error?.message || error);
      if (!hasSmtpConfig()) {
        throw error;
      }
      console.warn('⚠️ Falling back to SMTP for this email.');
    }
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { provider: 'console', messageId: null };
  }

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'GourmetAI <noreply@gourmetai.com>',
    to,
    subject,
    html,
    text,
  });
  return { provider: 'smtp', messageId: info.messageId };
};

/**
 * Generate password reset token
 */
export const generateResetToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (email, resetToken, userName) => {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'GourmetAI <noreply@gourmetai.com>',
    to: email,
    subject: 'Password Reset Request - GourmetAI',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #fb923c 0%, #f97316 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
            .button { display: inline-block; background: linear-gradient(135deg, #fb923c 0%, #f97316 100%); color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
            .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 28px;">🍳 GourmetAI</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Password Reset Request</p>
            </div>
            <div class="content">
              <p>Hi ${userName || 'there'},</p>
              
              <p>We received a request to reset your password for your GourmetAI account. Click the button below to create a new password:</p>
              
              <div style="text-align: center;">
                <a href="${resetUrl}" class="button" style="color: #ffffff; text-decoration: none;">Reset Password</a>
              </div>
              
              <div class="warning">
                <strong>⚠️ Security Notice:</strong>
                <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                  <li>This link will expire in 15 minutes</li>
                  <li>If you didn't request this, please ignore this email</li>
                  <li>Your password won't change until you create a new one</li>
                </ul>
              </div>
              
              <p style="margin-top: 30px;">Happy cooking! 👨‍🍳</p>
              <p style="margin: 5px 0;"><strong>The GourmetAI Team</strong></p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
              <p>© ${new Date().getFullYear()} GourmetAI. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Hi ${userName || 'there'},

We received a request to reset your password for your GourmetAI account.

Reset your password by clicking this link:
${resetUrl}

This link will expire in 15 minutes.

If you didn't request this, please ignore this email. Your password won't change until you create a new one.

Happy cooking!
The GourmetAI Team

---
This is an automated email. Please do not reply.
© ${new Date().getFullYear()} GourmetAI. All rights reserved.
    `,
  };

  try {
    const result = await sendMail({
      to: email,
      subject: mailOptions.subject,
      html: mailOptions.html,
      text: mailOptions.text,
    });

    if (result.provider === 'console') {
      // No provider configured: log reset link instead (development only)
      console.log('\n📧 ===== PASSWORD RESET EMAIL =====');
      console.log('To:', email);
      console.log('Subject:', mailOptions.subject);
      console.log('Reset URL:', resetUrl);
      console.log('Token:', resetToken);
      console.log('=====================================\n');
      return { success: true, message: 'Email logged to console (no email service configured)' };
    }

    console.log(`✅ Password reset email sent via ${result.provider}:`, result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Failed to send password reset email:', error?.message || error);
    throw error;
  }
};

/**
 * Send welcome email
 */
export const sendWelcomeEmail = async (email, userName) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'GourmetAI <noreply@gourmetai.com>',
    to: email,
    subject: 'Welcome to GourmetAI! 🎉',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #fb923c 0%, #f97316 100%); color: white; padding: 40px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
            .feature { margin: 20px 0; padding: 15px; background: #fef3c7; border-radius: 8px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 32px;">🍳 Welcome to GourmetAI!</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <p>Welcome to GourmetAI! We're excited to have you join our community of food lovers. 🎉</p>
              
              <p><strong>Here's what you can do:</strong></p>
              
              <div class="feature">
                <strong>✨ AI Recipe Generator</strong><br>
                Generate personalized recipes based on your ingredients
              </div>
              
              <div class="feature">
                <strong>📦 Smart Pantry</strong><br>
                Track your ingredients and expiry dates
              </div>
              
              <div class="feature">
                <strong>📅 Meal Planner</strong><br>
                Plan your weekly meals effortlessly
              </div>
              
              <div class="feature">
                <strong>🛒 Shopping List</strong><br>
                Auto-generate shopping lists from your meal plans
              </div>
              
              <p style="margin-top: 30px;">Ready to start cooking? Log in and explore!</p>
              
              <p>Happy cooking! 👨‍🍳</p>
              <p><strong>The GourmetAI Team</strong></p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const result = await sendMail({
      to: email,
      subject: mailOptions.subject,
      html: mailOptions.html,
    });

    if (result.provider === 'console') {
      console.log('\n📧 ===== WELCOME EMAIL =====');
      console.log('To:', email);
      console.log('Subject:', mailOptions.subject);
      console.log('===========================\n');
      return { success: true, message: 'Email logged to console' };
    }

    console.log(`✅ Welcome email sent via ${result.provider}:`, result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Failed to send welcome email:', error?.message || error);
    // Don't throw error for welcome email - it's not critical
    return { success: false, error: error.message };
  }
};

export default {
  sendPasswordResetEmail,
  sendWelcomeEmail,
  generateResetToken,
};
