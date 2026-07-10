import { CallHandler, ExecutionContext, NotFoundException } from '@nestjs/common';
import { of } from 'rxjs';
import { ApiExceptionFilter } from '../src/common/http/api-exception.filter';
import { ApiResponseInterceptor } from '../src/common/http/api-response.interceptor';
import { buildCorsOptions } from '../src/config/cors.config';

describe('frontend API contract', () => {
  function httpContext(path = '/auth/me', language = 'en'): ExecutionContext {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    return {
      switchToHttp: () => ({
        getRequest: () => ({
          path,
          headers: {
            'accept-language': language,
          },
        }),
        getResponse: () => response,
      }),
    } as unknown as ExecutionContext;
  }

  it('wraps successful responses in a stable envelope', (done) => {
    const interceptor = new ApiResponseInterceptor();
    const next: CallHandler = {
      handle: () => of({ id: 'user-1' }),
    };

    interceptor.intercept(httpContext('/auth/me'), next).subscribe((result: unknown) => {
      expect(result).toEqual({
        success: true,
        data: { id: 'user-1' },
        meta: {
          path: '/auth/me',
          timestamp: expect.any(String),
        },
      });
      done();
    });
  });

  it('wraps errors in a stable localized envelope', () => {
    const filter = new ApiExceptionFilter();
    const context = httpContext('/merchant-stores/missing', 'ar');
    const response = context.switchToHttp().getResponse();

    filter.catch(new NotFoundException('المتجر غير موجود'), context);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'المتجر غير موجود',
      },
      meta: {
        path: '/merchant-stores/missing',
        timestamp: expect.any(String),
      },
    });
  });

  it('allows Angular admin and Ionic mobile dev origins by default', () => {
    const options = buildCorsOptions({});

    expect(options.origin).toEqual(['http://localhost:4200', 'http://localhost:8100']);
    expect(options.credentials).toBe(true);
  });

  it('parses production CORS origins from environment config', () => {
    const options = buildCorsOptions({
      CORS_ORIGINS: 'https://admin.foodrescue.eg, https://app.foodrescue.eg',
    });

    expect(options.origin).toEqual(['https://admin.foodrescue.eg', 'https://app.foodrescue.eg']);
  });
});
