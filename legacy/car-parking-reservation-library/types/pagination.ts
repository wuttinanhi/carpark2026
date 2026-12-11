export interface PaginationResult<T> {
  data: T[];
  current_page: number;
  per_page: number;
  total_page: number;
  total_items: number;
}

export interface PaginationOptions {
  order_by: string;
  page: number;
  limit: number;
  sort_by: string;
  search?: string;
}
