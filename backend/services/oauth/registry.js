import googleProvider from "./providers/google.js";
import githubProvider from "./providers/github.js";

// Registry of OAuth providers. New provider = new file in ./providers + one entry here.
const providers = new Map([
  [googleProvider.key, googleProvider],
  [githubProvider.key, githubProvider],
]);

export const getProvider = (key) => {
  const provider = providers.get(key);
  if (!provider) {
    throw new Error(`Unknown OAuth provider: ${key}`);
  }
  return provider;
};

export const providerKeys = () => [...providers.keys()];
