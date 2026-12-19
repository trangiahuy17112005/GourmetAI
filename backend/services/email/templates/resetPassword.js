export const resetPasswordTemplate = ({ resetUrl, userName }) => {
  const year = new Date().getFullYear();
  const greeting = userName || "there";

  return {
    subject: "Password Reset Request - GourmetAI",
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
              <p>Hi ${greeting},</p>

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
              <p>© ${year} GourmetAI. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Hi ${greeting},

We received a request to reset your password for your GourmetAI account.

Reset your password by clicking this link:
${resetUrl}

This link will expire in 15 minutes.

If you didn't request this, please ignore this email. Your password won't change until you create a new one.

Happy cooking!
The GourmetAI Team

---
This is an automated email. Please do not reply.
© ${year} GourmetAI. All rights reserved.
    `,
  };
};
