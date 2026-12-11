/**
 * Structured error payload returned by the backend API.
 */
export interface ApiErrorPayload {
  error: string;
  details?: Record<string, string[]>;
}

/**
 * Typed HTTP error thrown by ApiClient when a request fails.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly details?: Record<string, string[]>;

  /**
   * Creates an ApiError with HTTP status, message, and optional field details.
   * @param status HTTP status code returned by the server.
   * @param message Human-readable error message.
   * @param details Optional map of field names to validation error messages.
   */
  constructor(
    status: number,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}
