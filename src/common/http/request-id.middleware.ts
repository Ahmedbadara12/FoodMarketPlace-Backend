import { Injectable, NestMiddleware } from '@nestjs/common';
import { REQUEST_ID_HEADER, resolveRequestId, RequestIdRequestLike } from './request-id.util';

interface ResponseLike {
  setHeader(name: string, value: string): void;
}

type NextFunction = () => void;

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(request: RequestIdRequestLike, response: ResponseLike, next: NextFunction): void {
    const requestId = resolveRequestId(request);

    request.requestId = requestId;
    request.headers = {
      ...(request.headers ?? {}),
      [REQUEST_ID_HEADER]: requestId,
    };
    response.setHeader(REQUEST_ID_HEADER, requestId);
    next();
  }
}
