import { API_MESSAGES, FRONTEND_CONFIG } from '@/constants';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!FRONTEND_CONFIG.apiBaseUrl) {
    throw new ApiError(API_MESSAGES.missingApiUrl, 0);
  }

  let response: Response;
  try {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    response = await fetch(`${FRONTEND_CONFIG.apiBaseUrl}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch {
    throw new ApiError(API_MESSAGES.connectionFailed, 0);
  }

  const responseText = await response.text();
  let body: unknown = null;
  if (responseText) {
    try {
      body = JSON.parse(responseText);
    } catch {
      throw new ApiError(API_MESSAGES.invalidResponse, response.status);
    }
  } else if (response.ok) {
    throw new ApiError(API_MESSAGES.emptyResponse, response.status);
  }
  if (!response.ok) {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof body.message === 'string'
        ? body.message
        : `The request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return body as T;
}
