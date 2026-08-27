export class NormalizedApiError extends Error {
  public status?: number;
  public code: string;
  public originalError: any;

  constructor(message: string, status?: number, code: string = 'UNKNOWN', originalError?: any) {
    super(message);
    this.name = 'NormalizedApiError';
    this.status = status;
    this.code = code;
    this.originalError = originalError;
  }
}

export function normalizeError(error: any): NormalizedApiError {
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;
    const message = data?.detail || data?.message || error.message;

    let code = 'SERVER_ERROR';
    if (status === 401) code = 'UNAUTHORIZED';
    else if (status === 403) code = 'FORBIDDEN';
    else if (status === 404) code = 'NOT_FOUND';
    else if (status === 409) code = 'CONFLICT';
    else if (status === 422) code = 'VALIDATION_ERROR';
    else if (status === 429) code = 'RATE_LIMIT';

    return new NormalizedApiError(message, status, code, error);
  } else if (error.request) {
    return new NormalizedApiError('Network connectivity problem', undefined, 'NETWORK_ERROR', error);
  } else {
    return new NormalizedApiError(error.message, undefined, 'UNKNOWN', error);
  }
}
