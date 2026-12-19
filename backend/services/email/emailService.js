import { getConfiguredProviders } from "./providerRegistry.js";
import consoleProvider from "./providers/console.js";
import { resetPasswordTemplate } from "./templates/resetPassword.js";
import { getFrontendUrl } from "../../config/appUrls.js";

const isProduction = () => process.env.NODE_ENV === "production";

// Dispatch over configured providers in order (Gmail API -> SMTP).
// A failing provider falls through to the next one; with none configured
// the console provider reports `provider: 'console'`.
const sendMail = async (message) => {
  const providers = getConfiguredProviders();
  if (providers.length === 0) {
    return consoleProvider.send(message);
  }

  let lastError;
  for (const provider of providers) {
    try {
      return await provider.send(message);
    } catch (error) {
      lastError = error;
      console.error(`❌ ${provider.key} send failed:`, error?.message || error);
    }
  }
  throw lastError;
};

export const sendPasswordResetEmail = async (email, resetToken, userName) => {
  const resetUrl = `${getFrontendUrl()}/reset-password/${resetToken}`;
  const { subject, html, text } = resetPasswordTemplate({ resetUrl, userName });

  try {
    const result = await sendMail({ to: email, subject, html, text });

    if (result.provider === "console") {
      if (isProduction()) {
        throw new Error("No email provider configured for password reset in production");
      }
      // Development only: without a configured provider, surface the link in logs.
      console.log("\n📧 ===== PASSWORD RESET EMAIL =====");
      console.log("To:", email);
      console.log("Subject:", subject);
      console.log("Reset URL:", resetUrl);
      console.log("===================================\n");
      return {
        success: true,
        message: "Email logged to console (no email service configured)",
      };
    }

    console.log(`✅ Password reset email sent via ${result.provider}:`, result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error("❌ Failed to send password reset email:", error?.message || error);
    throw error;
  }
};
