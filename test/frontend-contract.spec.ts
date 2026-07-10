import { CallHandler, ExecutionContext, NotFoundException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { of } from 'rxjs';
import { ApiExceptionFilter } from '../src/common/http/api-exception.filter';
import { ApiResponseInterceptor } from '../src/common/http/api-response.interceptor';
import { buildCorsOptions } from '../src/config/cors.config';
import { createSwaggerDocument } from '../src/config/swagger.config';
import { DocsOnlyModule } from '../src/docs/docs-only.module';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AiController } from '../src/modules/ai/ai.controller';
import { AuthController } from '../src/modules/auth/auth.controller';
import { CartsController } from '../src/modules/carts/carts.controller';
import { CategoriesController } from '../src/modules/categories/categories.controller';
import { FoodItemsController } from '../src/modules/food-items/food-items.controller';
import { FrontendBffController } from '../src/modules/frontend-bff/frontend-bff.controller';
import { MerchantStoresController } from '../src/modules/merchant-stores/merchant-stores.controller';
import { OrdersController } from '../src/modules/orders/orders.controller';
import { PaymentsController } from '../src/modules/payments/payments.controller';
import { RbacController } from '../src/modules/rbac/rbac.controller';
import { SurpriseBagsController } from '../src/modules/surprise-bags/surprise-bags.controller';
import { HealthController } from '../src/modules/health/health.controller';
import { UploadsController } from '../src/modules/uploads/uploads.controller';

const SWAGGER_METADATA = {
  API_TAGS: 'swagger/apiUseTags',
  API_RESPONSE: 'swagger/apiResponse',
} as const;

describe('frontend API contract', () => {
  function httpContext(
    path = '/auth/me',
    language = 'en',
    query: Record<string, string> = {},
    requestId = 'req-test-1',
  ): ExecutionContext {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    return {
      switchToHttp: () => ({
        getRequest: () => ({
          path,
          query,
          headers: {
            'accept-language': language,
            'x-request-id': requestId,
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
          language: 'en',
          requestId: 'req-test-1',
          timestamp: expect.any(String),
        },
      });
      done();
    });
  });

  it('wraps errors in a stable localized envelope', () => {
    const filter = new ApiExceptionFilter();
    const context = httpContext('/merchant-stores/missing', 'en', { lang: 'ar' });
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
        language: 'ar',
        requestId: 'req-test-1',
        timestamp: expect.any(String),
      },
    });
  });

  it('documents success responses with the same API envelope used at runtime', async () => {
    const app = await NestFactory.create(DocsOnlyModule, { logger: false });
    const document = createSwaggerDocument(app);

    const loginCreatedResponse = document.paths['/auth/login']?.post?.responses?.['201'];
    const schema = loginCreatedResponse && 'content' in loginCreatedResponse
      ? loginCreatedResponse.content?.['application/json']?.schema
      : undefined;

    expect(schema).toMatchObject({
      type: 'object',
      required: ['success', 'data', 'meta'],
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object' },
        meta: {
          type: 'object',
          required: ['path', 'language', 'requestId', 'timestamp'],
          properties: {
            path: { type: 'string' },
            language: { type: 'string', enum: ['en', 'ar'] },
            requestId: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    });

    await app.close();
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
      [AiController, ['ai assistant']],
      [HealthController, ['health']],
      [UploadsController, ['uploads']],
      [CartsController, ['cart']],
      [CategoriesController, ['categories']],
      [FoodItemsController, ['items']],
      [FrontendBffController, ['frontend']],
      [MerchantStoresController, ['merchant stores']],
      [SurpriseBagsController, ['surprise bags']],
      [OrdersController, ['orders']],
      [PaymentsController, ['payments']],
      [RbacController, ['rbac']],
      [AdminController, ['admin']],
    ]);

    for (const [controller, tags] of expectedTags) {
      expect(Reflect.getMetadata(SWAGGER_METADATA.API_TAGS, controller)).toEqual(tags);
    }
  });

  it('documents real API controller responses with the runtime envelope', () => {
    const responses = Reflect.getMetadata(SWAGGER_METADATA.API_RESPONSE, AuthController.prototype.login);

    expect(responses?.['201']?.schema).toMatchObject({
      required: ['success', 'data', 'meta'],
      properties: {
        meta: {
          required: ['path', 'language', 'requestId', 'timestamp'],
          properties: {
            language: { enum: ['en', 'ar'] },
            requestId: { type: 'string' },
          },
        },
      },
    });
  });

  it('documents health endpoints for deployment and frontend availability checks', async () => {
    const app = await NestFactory.create(DocsOnlyModule, { logger: false });
    const { applyApiVersioning } = await import('../src/config/api-versioning.config');
    applyApiVersioning(app);
    const document = createSwaggerDocument(app);

    expect(document.paths['/api/v1/health']?.get?.tags).toEqual(['health']);
    expect(document.paths['/api/v1/health/ready']?.get?.tags).toEqual(['health']);
    expect(document.paths['/health']).toBeUndefined();

    await app.close();
  });

  it('documents free AI assistant and store analytics endpoints for frontend clients', async () => {
    const app = await NestFactory.create(DocsOnlyModule, { logger: false });
    const { applyApiVersioning } = await import('../src/config/api-versioning.config');
    applyApiVersioning(app);
    const document = createSwaggerDocument(app);

    expect(document.paths['/api/v1/assistant/chat']?.post?.tags).toEqual(['ai assistant']);
    expect(document.paths['/api/v1/merchant-stores/{storeId}/analytics']?.get?.tags).toEqual(['ai assistant']);

    await app.close();
  });

  it('documents frontend aggregate endpoints under the versioned API prefix', async () => {
    const app = await NestFactory.create(DocsOnlyModule, { logger: false });
    const { applyApiVersioning } = await import('../src/config/api-versioning.config');
    applyApiVersioning(app);
    const document = createSwaggerDocument(app);

    expect(document.paths['/api/v1/frontend/mobile-home']?.get?.tags).toEqual(['frontend']);
    expect(document.paths['/api/v1/merchant-stores/{storeId}/dashboard-summary']?.get?.tags).toEqual(['frontend']);

    await app.close();
  });

  it('documents multipart image uploads for frontend clients', async () => {
    const app = await NestFactory.create(DocsOnlyModule, { logger: false });
    const { applyApiVersioning } = await import('../src/config/api-versioning.config');
    applyApiVersioning(app);
    const document = createSwaggerDocument(app);

    expect(document.paths['/api/v1/uploads/images']?.post?.requestBody).toMatchObject({
      content: {
        'multipart/form-data': {
          schema: {
            required: ['file'],
          },
        },
      },
    });

    await app.close();
  });

  it('documents every JSON envelope response with a concrete example', async () => {
    const app = await NestFactory.create(DocsOnlyModule, { logger: false });
    const document = createSwaggerDocument(app);
    const missingExamples: string[] = [];

    for (const [path, pathItem] of Object.entries(document.paths)) {
      for (const method of ['get', 'post', 'patch', 'put', 'delete'] as const) {
        const operation = pathItem?.[method];
        const responses = operation?.responses;

        if (!responses) {
          continue;
        }

        for (const [statusCode, response] of Object.entries(responses)) {
          if (!response) {
            continue;
          }

          if (!('content' in response)) {
            continue;
          }

          const jsonContent = response.content?.['application/json'];
          const required = jsonContent?.schema && 'required' in jsonContent.schema
            ? jsonContent.schema.required
            : undefined;
          const isEnvelope = Array.isArray(required) && required.includes('success') && required.includes('data');

          if (isEnvelope && !jsonContent?.example) {
            missingExamples.push(`${method.toUpperCase()} ${path} ${statusCode}`);
          }
        }
      }
    }

    expect(missingExamples).toEqual([]);

    await app.close();
  });

  it('documents every JSON envelope response with a precise data schema', async () => {
    const app = await NestFactory.create(DocsOnlyModule, { logger: false });
    const document = createSwaggerDocument(app);
    const genericDataSchemas: string[] = [];

    for (const [path, pathItem] of Object.entries(document.paths)) {
      for (const method of ['get', 'post', 'patch', 'put', 'delete'] as const) {
        const operation = pathItem?.[method];

        if (!operation?.responses) {
          continue;
        }

        for (const [statusCode, response] of Object.entries(operation.responses)) {
          if (!response || !('content' in response)) {
            continue;
          }

          const jsonContent = response.content?.['application/json'];
          const schema = jsonContent?.schema;

          if (!schema || !('properties' in schema)) {
            continue;
          }

          const required = 'required' in schema ? schema.required : undefined;
          const dataSchema = schema.properties?.data;
          const isEnvelope = Array.isArray(required) && required.includes('success') && required.includes('data');

          if (isEnvelope && JSON.stringify(dataSchema) === JSON.stringify({ type: 'object' })) {
            genericDataSchemas.push(`${method.toUpperCase()} ${path} ${statusCode}`);
          }
        }
      }
    }

    expect(genericDataSchemas).toEqual([]);

    await app.close();
  });
});
