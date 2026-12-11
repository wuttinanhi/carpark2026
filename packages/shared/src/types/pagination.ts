import type { SortDirection } from "../enums/sort-direction.enum.js";

/**
 * Query parameters for paginated API endpoints.
 */
export interface PaginationOptions {
  page: number;
  limit: number;
  order_by: string;
  sort_by: SortDirection;
  search?: string;
}

/**
 * Standard paginated response envelope returned by list endpoints.
 */
export interface PaginationResult<T> {
  data: T[];
  current_page: number;
  per_page: number;
  total_page: number;
  total_items: number;
}
