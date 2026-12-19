// Last-resort provider used when no real email transport is configured.
// Delivery is handled by emailService (logs in development, refuses in production).
export const consoleProvider = {
  key: "console",
  isConfigured: () => true,
  send: async () => ({ provider: "console", messageId: null }),
};

export default consoleProvider;
