export interface ApiResult<T> {
  code: number;
  message?: string;
  msg?: string;
  data: T;
  traceId?: string;
  durationMs?: number;
}

export interface PageResult<T> {
  items: T[];
  list?: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PageParams {
  page?: number;
  pageNum?: number;
  pageSize: number;
}
