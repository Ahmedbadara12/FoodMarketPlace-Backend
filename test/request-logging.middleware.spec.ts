import { EventEmitter } from 'events';
import { RequestLoggingMiddleware } from '../src/common/http/request-logging.middleware';

class ResponseStub extends EventEmitter {
  statusCode = 200;
}

describe('RequestLoggingMiddleware', () => {
  it('logs a structured request summary when the response finishes', () => {
    const logger = {
      log: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };
    const middleware = new RequestLoggingMiddleware(logger as never);
    const response = new ResponseStub();
    const request = {
      method: 'GET',
      originalUrl: '/auth/me',
      ip: '127.0.0.1',
      requestId: 'req-test-1',
      headers: {
        'user-agent': 'jest-agent',
        authorization: 'Bearer secret-token',
        cookie: 'refreshToken=secret-cookie',
      },
    };

    middleware.use(request as never, response as never, jest.fn());
    response.emit('finish');

    expect(logger.log).toHaveBeenCalledWith(
      expect.stringContaining('"requestId":"req-test-1"'),
    );
    expect(logger.log).toHaveBeenCalledWith(
      expect.stringContaining('"method":"GET"'),
    );
    expect(logger.log).toHaveBeenCalledWith(
      expect.stringContaining('"path":"/auth/me"'),
    );
    expect(logger.log).toHaveBeenCalledWith(
      expect.stringContaining('"statusCode":200'),
    );
    expect(logger.log).toHaveBeenCalledWith(
      expect.stringContaining('"userAgent":"jest-agent"'),
    );
    expect(logger.log.mock.calls[0][0]).not.toContain('secret-token');
    expect(logger.log.mock.calls[0][0]).not.toContain('secret-cookie');
  });

  it('logs server errors at error level', () => {
    const logger = {
      log: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };
    const middleware = new RequestLoggingMiddleware(logger as never);
    const response = new ResponseStub();
    response.statusCode = 503;

    middleware.use(
      {
        method: 'POST',
        originalUrl: '/payments/webhooks/paymob',
        requestId: 'req-test-2',
        headers: {},
      } as never,
      response as never,
      jest.fn(),
    );
    response.emit('finish');

    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining('"statusCode":503'),
    );
    expect(logger.log).not.toHaveBeenCalled();
  });
});
