/**
 * Contract every OAuth identity provider must implement.
 * Adding a provider = add a new file under ./providers + register it in registry.js.
 */
export class OAuthProvider {
  constructor(key) {
    this.key = key;
  }

  /** @returns {boolean} true when the provider credentials are configured. */
  isConfigured() {
    throw new Error(`${this.key}: isConfigured() must be implemented`);
  }

  /** @returns {string} provider authorization URL to redirect the user to. */
  buildAuthUrl(_params) {
    throw new Error(`${this.key}: buildAuthUrl() must be implemented`);
  }

  /** @returns {Promise<string>} OAuth access token for the authorization code. */
  async exchangeCode(_params) {
    throw new Error(`${this.key}: exchangeCode() must be implemented`);
  }

  /** @returns {Promise<{ email: string, name: string }>} normalized user profile. */
  async fetchProfile(_accessToken) {
    throw new Error(`${this.key}: fetchProfile() must be implemented`);
  }
}
