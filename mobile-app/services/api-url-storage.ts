import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL_STORAGE_KEY = "carpark_mobile_api_url";
const FALLBACK_API_URL = "http://10.0.2.2:8080";

/**
 * Strips trailing slashes and whitespace from an API base URL.
 * @param url Raw API URL entered by the user or environment.
 */
export function normalizeApiUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

/**
 * Returns the default API base URL from EXPO_PUBLIC_API_URL or Android emulator localhost.
 */
export function getDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return normalizeApiUrl(envUrl);
  }
  return FALLBACK_API_URL;
}

/**
 * Loads the persisted API base URL from AsyncStorage, falling back to the default URL.
 */
export async function getStoredApiUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    if (saved && saved.trim().length > 0) {
      return normalizeApiUrl(saved);
    }
  } catch {
    // Fall back to default URL when AsyncStorage is unavailable.
  }
  return getDefaultApiUrl();
}

/**
 * Persists a custom API base URL in AsyncStorage and returns the normalized URL.
 * @param url Custom API base URL.
 */
export async function saveStoredApiUrl(url: string): Promise<string> {
  const normalized = normalizeApiUrl(url);
  if (!normalized) {
    return getDefaultApiUrl();
  }
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, normalized);
  return normalized;
}

/**
 * Clears any custom API URL override and returns the default API URL.
 */
export async function clearStoredApiUrl(): Promise<string> {
  await AsyncStorage.removeItem(API_URL_STORAGE_KEY);
  return getDefaultApiUrl();
}
