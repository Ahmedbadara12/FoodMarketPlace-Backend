import { CallHandler, ExecutionContext, NotFoundException } from '@nestjs/common';
import { DECORATORS } from '@nestjs/swagger/dist/constants';
import { of } from 'rxjs';
import { ApiExceptionFilter } from '../src/common/http/api-exception.filter';
import { ApiResponseInterceptor } from '../src/common/http/api-response.interceptor';
import { buildCorsOptions } from '../src/config/cors.config';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AuthController } from '../src/modules/auth/auth.controller';
import { CartsController } from '../src/modules/carts/carts.controller';
import { MerchantStoresController } from '../src/modules/merchant-stores/merchant-stores.controller';
import { OrdersController } from '../src/modules/orders/orders.controller';
import { PaymentsController } from '../src/modules/payments/payments.controller';
import { SurpriseBagsController } from '../src/modules/surprise-bags/surprise-bags.controller';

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

  it('groups real API controllers by module in Swagger', () => {
    const expectedTags = new Map<Function, string[]>([
      [AuthController, ['auth']],
      [CartsController, ['cart']],
      [MerchantStoresController, ['merchant stores']],
      [SurpriseBagsController, ['surprise bags']],
      [OrdersController, ['orders']],
      [PaymentsController, ['payments']],
      [AdminController, ['admin']],
    ]);

    for (const [controller, tags] of expectedTags) {
      expect(Reflect.getMetadata(DECORATORS.API_TAGS, controller)).toEqual(tags);
    }
  });
});
