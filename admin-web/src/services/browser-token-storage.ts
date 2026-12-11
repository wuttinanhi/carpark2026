import type { TokenPair, TokenStorage } from "@carpark/shared";

const ACCESS_TOKEN_KEY = "carpark_admin_access_token";
const REFRESH_TOKEN_KEY = "carpark_admin_refresh_token";

/**
 * Browser localStorage-backed TokenStorage implementation for @carpark/shared ApiClient.
 */
export class BrowserTokenStorage implements TokenStorage {
  /**
   * Reads the persisted access and refresh tokens from localStorage.
   */
  public getTokens(): TokenPair | null {
    try {
      const access = window.localStorage.getItem(ACCESS_TOKEN_KEY);
      const refresh = window.localStorage.getItem(REFRESH_TOKEN_KEY);
      if (!access || !refresh) {
        return null;
      }
      return { access, refresh };
    } catch {
      return null;
    }
  }

  /**
   * Persists the access and refresh token pair in localStorage.
   * @param tokens JWT token pair returned by the API.
   */
  public setTokens(tokens: TokenPair): void {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
  }

  /**
   * Removes persisted access and refresh tokens from localStorage.
   */
  public clearTokens(): void {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}
