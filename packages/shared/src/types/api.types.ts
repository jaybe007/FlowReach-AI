export interface IApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message?: string;
  data: T;
  timestamp: string;
}

export interface IPaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IPaginatedResponse<T = any> extends IApiResponse<T[]> {
  meta: IPaginationMeta;
}

export interface IApiErrorDetail {
  field?: string;
  issue: string;
}

export interface IApiErrorResponse {
  success: false;
  statusCode: number;
  error: string;
  message: string;
  details?: IApiErrorDetail[];
  traceId?: string;
  timestamp: string;
}
