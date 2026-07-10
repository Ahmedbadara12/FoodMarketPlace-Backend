import { applyDecorators } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiQuery,
  ApiResponseOptions,
} from '@nestjs/swagger';

const metaSchema = {
  type: 'object',
  required: ['path', 'language', 'requestId', 'timestamp'],
  properties: {
    path: { type: 'string', example: '/auth/login' },
    language: { type: 'string', enum: ['en', 'ar'], example: 'en' },
    requestId: { type: 'string', example: 'req_01J0Z4YQ9W8D7V6H5C4B3A2N1M' },
    timestamp: { type: 'string', format: 'date-time' },
  },
} as const;

const objectDataSchema = { type: 'object' } as const;

export function apiEnvelopeSchema(dataSchema: Record<string, unknown> = objectDataSchema): Record<string, unknown> {
  return {
    type: 'object',
    required: ['success', 'data', 'meta'],
    properties: {
      success: { type: 'boolean', example: true },
      data: dataSchema,
      meta: metaSchema,
    },
  };
}

export function ApiEnvelopeOk(options: ApiResponseOptions = {}): MethodDecorator {
  return applyDecorators(
    ApiLanguageQuery(),
    ApiOkResponse({
      ...options,
      schema: apiEnvelopeSchema(objectDataSchema),
    }),
  );
}

export function ApiEnvelopeCreated(options: ApiResponseOptions = {}): MethodDecorator {
  return applyDecorators(
    ApiLanguageQuery(),
    ApiCreatedResponse({
      ...options,
      schema: apiEnvelopeSchema(objectDataSchema),
    }),
  );
}

function ApiLanguageQuery(): MethodDecorator {
  return ApiQuery({
    name: 'lang',
    required: false,
    enum: ['en', 'ar'],
    description: 'Response language override. If omitted, x-language or Accept-Language is used.',
  });
}
