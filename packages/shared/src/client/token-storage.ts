/**
 * JWT access and refresh token pair persisted by TokenStorage.
 */
export interface TokenPair {
  access: string;
  refresh: string;
}

/**
 * Storage abstraction supporting synchronous or asynchronous token persistence
 * across web localStorage, React Native AsyncStorage, and in-memory tests.
 */
export interface TokenStorage {
  getTokens(): Promise<TokenPair | null> | TokenPair | null;
  setTokens(tokens: TokenPair): Promise<void> | void;
  clearTokens(): Promise<void> | void;
}

/**
 * In-memory TokenStorage implementation suitable for tests and non-persistent sessions.
 */
export class MemoryTokenStorage implements TokenStorage {
  private tokens: TokenPair | null = null;

  /**
   * Returns a shallow copy of the stored token pair, or null if cleared.
   */
  public getTokens(): TokenPair | null {
    return this.tokens ? { ...this.tokens } : null;
  }

  /**
   * Stores a copy of the provided access and refresh tokens in memory.
   * @param tokens Token pair to persist.
   */
  public setTokens(tokens: TokenPair): void {
    this.tokens = { ...tokens };
  }

  /**
   * Removes any stored tokens from memory.
   */
  public clearTokens(): void {
    this.tokens = null;
  }
}
