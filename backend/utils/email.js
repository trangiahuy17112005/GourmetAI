import nodemailer from 'nodemailer';
import crypto from 'crypto';

// Create transporter
const createTransporter = () => {
  // Check if email is properly configured
  const hasEmailConfig = process.env.EMAIL_HOST && 
                         process.env.EMAIL_USER && 
                         process.env.EMAIL_PASSWORD &&
                         process.env.EMAIL_PASSWORD !== 'your-gmail-app-password';

  if (!hasEmailConfig) {
    console.warn('⚠️  Email service not configured properly. Emails will be logged to console.');
    console.warn('📝 To enable email:');
    console.warn('   1. Go to: https://myaccount.google.com/apppasswords');
    console.warn('   2. Generate App Password (16 characters)');
    console.warn('   3. Update EMAIL_PASSWORD in .env file');
    console.warn('   4. Restart backend server\n');
    return null;
  }

  // For development and production
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_PORT === '465',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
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
  const transporter = createTransporter();
  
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
            .button { display: inline-block; background: linear-gradient(135deg, #fb923c 0%, #f97316 100%); color: #000000; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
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
                <a href="${resetUrl}" class="button">Reset Password</a>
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

  if (!transporter) {
    // Log to console if email service not configured
    console.log('\n📧 ===== PASSWORD RESET EMAIL =====');
    console.log('To:', email);
    console.log('Subject:', mailOptions.subject);
    console.log('Reset URL:', resetUrl);
    console.log('Token:', resetToken);
    console.log('=====================================\n');
    return { success: true, message: 'Email logged to console (no email service configured)' };
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Password reset email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send password reset email:', error);
    throw error;
  }
};

/**
 * Send welcome email
 */
export const sendWelcomeEmail = async (email, userName) => {
  const transporter = createTransporter();
  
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

  if (!transporter) {
    console.log('\n📧 ===== WELCOME EMAIL =====');
    console.log('To:', email);
    console.log('Subject:', mailOptions.subject);
    console.log('===========================\n');
    return { success: true, message: 'Email logged to console' };
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Welcome email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Failed to send welcome email:', error);
    // Don't throw error for welcome email - it's not critical
    return { success: false, error: error.message };
  }
};

export default {
  sendPasswordResetEmail,
  sendWelcomeEmail,
  generateResetToken,
};
