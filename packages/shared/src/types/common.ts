/**
 * Response payload from the API health check endpoint.
 */
export interface HealthResponse {
  status: string;
  database?: string;
  timestamp?: string;
}

/**
 * Generic response payload containing a human-readable status message.
 */
export interface MessageResponse {
  message: string;
}
