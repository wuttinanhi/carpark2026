import { HttpMethod } from "../enums/http-method.enum.js";
import { ApiError } from "../types/api-error.js";
import type { RefreshResponse } from "../types/auth.js";
import { MemoryTokenStorage, type TokenStorage } from "./token-storage.js";

const AUTH_LOGIN_PATH = "/api/v1/auth/login/";
const AUTH_REFRESH_PATH = "/api/v1/auth/refresh/";

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = object;

/**
 * Configuration options for creating an ApiClient instance.
 */
export interface ApiClientOptions {
  baseUrl: string;
  tokenStorage?: TokenStorage;
  fetchImpl?: typeof fetch;
  onUnauthorized?: () => Promise<void> | void;
}

/**
 * Per-request options accepted by ApiClient methods.
 */
export interface ApiRequestOptions {
  query?: QueryParams;
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function normalizePath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

function isAuthBypassPath(path: string): boolean {
  const normalized = normalizePath(path).split("?")[0];
  return normalized === AUTH_LOGIN_PATH || normalized === AUTH_REFRESH_PATH;
}

function isStringArrayRecord(value: unknown): value is Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(
    (entry) =>
      Array.isArray(entry) && entry.every((item) => typeof item === "string"),
  );
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  const text = await response.text();
  if (!text) {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function buildApiError(status: number, statusText: string, payload: unknown): ApiError {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>;
    const rawMessage =
      typeof record.error === "string"
        ? record.error
        : typeof record.detail === "string"
          ? record.detail
          : typeof record.message === "string"
            ? record.message
            : statusText || `Request failed with status ${status}`;

    const details = isStringArrayRecord(record.details)
      ? record.details
      : undefined;

    return new ApiError(status, rawMessage, details);
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return new ApiError(status, payload);
  }

  return new ApiError(
    status,
    statusText || `Request failed with status ${status}`,
  );
}

/**
 * HTTP client wrapping fetch with Bearer auth, query serialization,
 * single-flight JWT refresh on 401 responses, and typed ApiError handling.
 */
export class ApiClient {
  private _baseUrl: string;
  private readonly _tokenStorage: TokenStorage;
  private readonly _fetchImpl?: typeof fetch;
  private readonly _onUnauthorized?: () => Promise<void> | void;
  private refreshPromise: Promise<string | null> | null = null;

  /**
   * Creates an ApiClient configured with a base URL and optional token storage.
   * @param options Client configuration options.
   */
  constructor(options: ApiClientOptions) {
    this._baseUrl = normalizeBaseUrl(options.baseUrl);
    this._tokenStorage = options.tokenStorage ?? new MemoryTokenStorage();
    this._fetchImpl = options.fetchImpl;
    this._onUnauthorized = options.onUnauthorized;
  }

  /**
   * Returns the normalized API base URL without trailing slashes.
   */
  public get baseUrl(): string {
    return this._baseUrl;
  }

  /**
   * Updates the API base URL at runtime without recreating services.
   */
  public set baseUrl(value: string) {
    this._baseUrl = normalizeBaseUrl(value);
  }

  /**
   * Returns the configured TokenStorage instance.
   */
  public get tokenStorage(): TokenStorage {
    return this._tokenStorage;
  }

  /**
   * Reads the currently stored access token if available.
   */
  public async getAccessToken(): Promise<string | null> {
    const tokens = await this._tokenStorage.getTokens();
    return tokens?.access ?? null;
  }

  /**
   * Builds a full request URL from a relative API path and optional query params.
   * @param path API endpoint path.
   * @param query Optional query parameters; null and undefined values are omitted.
   */
  public buildUrl(path: string, query?: QueryParams): string {
    const fullPath = `${this._baseUrl}${normalizePath(path)}`;
    if (!query) {
      return fullPath;
    }

    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        searchParams.set(key, String(value));
      }
    }

    const queryString = searchParams.toString();
    return queryString.length > 0 ? `${fullPath}?${queryString}` : fullPath;
  }

  /**
   * Sends a GET request.
   */
  public get<T>(
    path: string,
    query?: QueryParams,
    options?: Omit<ApiRequestOptions, "query" | "body">,
  ): Promise<T> {
    return this.request<T>(HttpMethod.GET, path, { ...options, query });
  }

  /**
   * Sends a POST request.
   */
  public post<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "body">,
  ): Promise<T> {
    return this.request<T>(HttpMethod.POST, path, { ...options, body });
  }

  /**
   * Sends a PUT request.
   */
  public put<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "body">,
  ): Promise<T> {
    return this.request<T>(HttpMethod.PUT, path, { ...options, body });
  }

  /**
   * Sends a PATCH request.
   */
  public patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "body">,
  ): Promise<T> {
    return this.request<T>(HttpMethod.PATCH, path, { ...options, body });
  }

  /**
   * Sends a DELETE request.
   */
  public delete<T>(
    path: string,
    options?: ApiRequestOptions,
  ): Promise<T> {
    return this.request<T>(HttpMethod.DELETE, path, options);
  }

  /**
   * Executes an HTTP request with automatic Bearer auth and 401 refresh retry.
   * @param method HTTP verb.
   * @param path API endpoint path.
   * @param options Optional query, body, headers, and auth skip flag.
   */
  public async request<T>(
    method: HttpMethod,
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<T> {
    return this.executeRequest<T>(method, path, options, false);
  }

  private getFetch(): typeof fetch {
    if (this._fetchImpl) {
      return this._fetchImpl;
    }
    return globalThis.fetch.bind(globalThis);
  }

  private async executeRequest<T>(
    method: HttpMethod,
    path: string,
    options: ApiRequestOptions,
    isRetry: boolean,
  ): Promise<T> {
    const bypassAuth = Boolean(options.skipAuth) || isAuthBypassPath(path);
    const headers: Record<string, string> = {
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    };

    if (!options.skipAuth) {
      const tokens = await this._tokenStorage.getTokens();
      if (tokens?.access && !headers.Authorization) {
        headers.Authorization = `Bearer ${tokens.access}`;
      }
    }

    const url = this.buildUrl(path, options.query);
    const fetchFn = this.getFetch();
    const response = await fetchFn(url, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    if (response.status === 401 && !bypassAuth && !isRetry) {
      const refreshedToken = await this.refreshAccessToken();
      if (refreshedToken) {
        return this.executeRequest<T>(method, path, options, true);
      }
    }

    const payload = await parseResponseBody(response);
    if (!response.ok) {
      throw buildApiError(response.status, response.statusText, payload);
    }

    return payload as T;
  }

  private async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.performRefresh().finally(() => {
      this.refreshPromise = null;
    });
    return this.refreshPromise;
  }

  private async performRefresh(): Promise<string | null> {
    const tokens = await this._tokenStorage.getTokens();
    if (!tokens?.refresh) {
      await this.handleRefreshFailure();
      return null;
    }

    try {
      const fetchFn = this.getFetch();
      const response = await fetchFn(this.buildUrl(AUTH_REFRESH_PATH), {
        method: HttpMethod.POST,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh: tokens.refresh }),
      });

      if (!response.ok) {
        await this.handleRefreshFailure();
        return null;
      }

      const payload = (await parseResponseBody(response)) as Partial<RefreshResponse> | undefined;
      if (!payload || typeof payload.access !== "string" || payload.access.length === 0) {
        await this.handleRefreshFailure();
        return null;
      }

      await this._tokenStorage.setTokens({
        access: payload.access,
        refresh: tokens.refresh,
      });
      return payload.access;
    } catch {
      await this.handleRefreshFailure();
      return null;
    }
  }

  private async handleRefreshFailure(): Promise<void> {
    await this._tokenStorage.clearTokens();
    if (this._onUnauthorized) {
      await this._onUnauthorized();
    }
  }
}
