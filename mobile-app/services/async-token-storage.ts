import AsyncStorage from "@react-native-async-storage/async-storage";
import type { TokenPair, TokenStorage } from "@carpark/shared";

const ACCESS_TOKEN_KEY = "carpark_mobile_access_token";
const REFRESH_TOKEN_KEY = "carpark_mobile_refresh_token";

/**
 * AsyncStorage-backed TokenStorage implementation for @carpark/shared ApiClient.
 */
export class AsyncTokenStorage implements TokenStorage {
  /**
   * Reads persisted access and refresh tokens from AsyncStorage.
   */
  public async getTokens(): Promise<TokenPair | null> {
    try {
      const [access, refresh] = await Promise.all([
        AsyncStorage.getItem(ACCESS_TOKEN_KEY),
        AsyncStorage.getItem(REFRESH_TOKEN_KEY),
      ]);
      if (!access || !refresh) {
        return null;
      }
      return { access, refresh };
    } catch {
      return null;
    }
  }

  /**
   * Persists the JWT access and refresh token pair into AsyncStorage.
   * @param tokens Access and refresh token pair returned by the API.
   */
  public async setTokens(tokens: TokenPair): Promise<void> {
    await Promise.all([
      AsyncStorage.setItem(ACCESS_TOKEN_KEY, tokens.access),
      AsyncStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh),
    ]);
  }

  /**
   * Removes persisted access and refresh tokens from AsyncStorage.
   */
  public async clearTokens(): Promise<void> {
    await Promise.all([
      AsyncStorage.removeItem(ACCESS_TOKEN_KEY),
      AsyncStorage.removeItem(REFRESH_TOKEN_KEY),
    ]);
  }
}
