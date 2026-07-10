import { randomUUID } from 'crypto';

export const REQUEST_ID_HEADER = 'x-request-id';

export interface RequestIdRequestLike {
  headers?: Record<string, string | string[] | undefined>;
  requestId?: string;
}

export function resolveRequestId(request: RequestIdRequestLike): string {
  if (request.requestId) {
    return request.requestId;
  }

  const headerValue = request.headers?.[REQUEST_ID_HEADER];
  const requestId = Array.isArray(headerValue) ? headerValue[0] : headerValue;

  return requestId?.trim() || randomUUID();
}
