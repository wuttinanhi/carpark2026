export interface RuntimeAppConfig {
  API_URL?: string;
}

declare global {
  interface Window {
    __APP_CONFIG__?: RuntimeAppConfig;
  }
}

const FALLBACK_API_URL = "http://localhost:8080";
const API_URL_STORAGE_KEY = "carpark_admin_api_url";

/**
 * Normalizes a base URL by trimming whitespace and removing trailing slashes.
 * @param url Raw URL string.
 */
export function normalizeApiUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

/**
 * Resolves the default API base URL from runtime container injection or Vite env.
 */
export function getDefaultApiUrl(): string {
  const runtimeUrl = window.__APP_CONFIG__?.API_URL;
  if (runtimeUrl && runtimeUrl.trim().length > 0) {
    return normalizeApiUrl(runtimeUrl);
  }

  const envUrl = import.meta.env.VITE_API_URL;
  if (typeof envUrl === "string" && envUrl.trim().length > 0) {
    return normalizeApiUrl(envUrl);
  }

  return FALLBACK_API_URL;
}

/**
 * Resolves the initial API URL, preferring any admin-configured override in localStorage.
 */
export function getInitialApiUrl(): string {
  try {
    const stored = window.localStorage.getItem(API_URL_STORAGE_KEY);
    if (stored && stored.trim().length > 0) {
      return normalizeApiUrl(stored);
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
  return getDefaultApiUrl();
}

/**
 * Persists or clears the custom API URL override in localStorage.
 * @param url Custom URL to persist, or null to reset to runtime default.
 */
export function persistApiUrlOverride(url: string | null): void {
  try {
    if (url && url.trim().length > 0) {
      window.localStorage.setItem(API_URL_STORAGE_KEY, normalizeApiUrl(url));
    } else {
      window.localStorage.removeItem(API_URL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}
