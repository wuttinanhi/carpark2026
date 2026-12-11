import { ApiError } from "../types/api-error.js";

const DEFAULT_ERROR_MESSAGE = "An unexpected error occurred";

function formatFieldDetails(details: Record<string, string[]>): string | null {
  const entries = Object.entries(details)
    .filter(([, messages]) => messages.length > 0)
    .map(([field, messages]) => `${field}: ${messages[0]}`);
  return entries.length > 0 ? entries.join("; ") : null;
}

/**
 * Extracts a display-ready error message from an ApiError, Error, or unknown thrown value.
 * @param err Unknown error value caught from an API call or UI action.
 * @param fallback Message returned when no descriptive text can be extracted.
 */
export function extractApiErrorMessage(
  err: unknown,
  fallback = DEFAULT_ERROR_MESSAGE,
): string {
  if (err instanceof ApiError) {
    const detailSummary = err.details ? formatFieldDetails(err.details) : null;
    if (detailSummary && err.message) {
      return `${err.message} (${detailSummary})`;
    }
    if (detailSummary) {
      return detailSummary;
    }
    return err.message || fallback;
  }

  if (err instanceof Error) {
    return err.message || fallback;
  }

  if (typeof err === "string") {
    return err.trim().length > 0 ? err : fallback;
  }

  if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (typeof record.error === "string" && record.error.trim().length > 0) {
      return record.error;
    }
    if (typeof record.message === "string" && record.message.trim().length > 0) {
      return record.message;
    }
  }

  return fallback;
}
