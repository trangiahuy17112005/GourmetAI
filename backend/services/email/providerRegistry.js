import gmailApiProvider from "./providers/gmailApi.js";
import smtpProvider from "./providers/smtp.js";
import consoleProvider from "./providers/console.js";

// Precedence matches the original behaviour: Gmail API first, SMTP as fallback.
const ORDERED_PROVIDERS = [gmailApiProvider, smtpProvider];

export const getConfiguredProviders = () =>
  ORDERED_PROVIDERS.filter((provider) => provider.isConfigured());

export const resolveProvider = () => getConfiguredProviders()[0] ?? consoleProvider;
