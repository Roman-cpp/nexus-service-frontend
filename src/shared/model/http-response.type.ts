export interface HttpSuccessResponse<T> {
  data: T;
}

export interface HttpErrorResponse {
  error: HttpError;
}

interface HttpError {
  code: string;
  details?: Detail[] | string;
  message: string;
}

interface Detail {
  path: string;
  message: string;
}
