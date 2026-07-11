type NodeEnvironment = 'development' | 'test' | 'production';

export interface ValidatedEnvironment {
  NODE_ENV: NodeEnvironment;
  PORT: number;
  DATABASE_HOST: string;
  DATABASE_PORT: number;
  DATABASE_USER: string;
  DATABASE_PASSWORD: string;
  DATABASE_NAME: string;
  DATABASE_SSL: boolean;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  REDIS_URL?: string;
  CORS_ORIGINS?: string;
  JOBS_ENABLED?: boolean;
  PAYMOB_ENABLED: boolean;
  PAYMOB_ACCEPT_BASE_URL: string;
  PAYMOB_API_KEY?: string;
  PAYMOB_INTEGRATION_ID?: string;
  PAYMOB_IFRAME_ID?: string;
  PAYMOB_HMAC_SECRET?: string;
}

const DEFAULTS = {
  NODE_ENV: 'development' as NodeEnvironment,
  PORT: 3000,
  DATABASE_HOST: 'localhost',
  DATABASE_PORT: 5432,
  DATABASE_USER: 'postgres',
  DATABASE_PASSWORD: 'postgres',
  DATABASE_NAME: 'food_rescue_marketplace',
  DATABASE_SSL: false,
  JWT_SECRET: 'change-me-in-production',
  JWT_EXPIRES_IN: '15m',
  PAYMOB_ACCEPT_BASE_URL: 'https://accept.paymob.com',
};

export function validateEnvironment(config: Record<string, unknown>): ValidatedEnvironment {
  const nodeEnv = stringValue(config.NODE_ENV, DEFAULTS.NODE_ENV) as NodeEnvironment;
  const isProduction = nodeEnv === 'production';
  const paymobEnabled = booleanValue(config.PAYMOB_ENABLED, false);
  const validated: ValidatedEnvironment = {
    NODE_ENV: nodeEnv,
    PORT: numberValue(config.PORT, DEFAULTS.PORT, 'PORT'),
    DATABASE_HOST: requiredString(config.DATABASE_HOST, 'DATABASE_HOST', isProduction, DEFAULTS.DATABASE_HOST),
    DATABASE_PORT: numberValue(config.DATABASE_PORT, DEFAULTS.DATABASE_PORT, 'DATABASE_PORT'),
    DATABASE_USER: requiredString(config.DATABASE_USER, 'DATABASE_USER', isProduction, DEFAULTS.DATABASE_USER),
    DATABASE_PASSWORD: requiredString(
      config.DATABASE_PASSWORD,
      'DATABASE_PASSWORD',
      isProduction,
      DEFAULTS.DATABASE_PASSWORD,
    ),
    DATABASE_NAME: requiredString(config.DATABASE_NAME, 'DATABASE_NAME', isProduction, DEFAULTS.DATABASE_NAME),
    DATABASE_SSL: booleanValue(config.DATABASE_SSL, DEFAULTS.DATABASE_SSL),
    JWT_SECRET: requiredString(config.JWT_SECRET, 'JWT_SECRET', isProduction, DEFAULTS.JWT_SECRET),
    JWT_EXPIRES_IN: stringValue(config.JWT_EXPIRES_IN, DEFAULTS.JWT_EXPIRES_IN),
    REDIS_URL: optionalUrl(config.REDIS_URL, 'REDIS_URL', ['redis:', 'rediss:']),
    CORS_ORIGINS: optionalString(config.CORS_ORIGINS),
    JOBS_ENABLED: booleanValue(config.JOBS_ENABLED, true),
    PAYMOB_ENABLED: paymobEnabled,
    PAYMOB_ACCEPT_BASE_URL: stringValue(config.PAYMOB_ACCEPT_BASE_URL, DEFAULTS.PAYMOB_ACCEPT_BASE_URL),
    PAYMOB_API_KEY: optionalString(config.PAYMOB_API_KEY),
    PAYMOB_INTEGRATION_ID: optionalString(config.PAYMOB_INTEGRATION_ID),
    PAYMOB_IFRAME_ID: optionalString(config.PAYMOB_IFRAME_ID),
    PAYMOB_HMAC_SECRET: optionalString(config.PAYMOB_HMAC_SECRET),
  };

  if (!['development', 'test', 'production'].includes(validated.NODE_ENV)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }

  if (isProduction && validated.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production');
  }

  if (isProduction && !validated.CORS_ORIGINS) {
    throw new Error('CORS_ORIGINS is required in production');
  }

  if (paymobEnabled) {
    requirePaymobField(validated.PAYMOB_API_KEY, 'PAYMOB_API_KEY');
    requirePaymobField(validated.PAYMOB_INTEGRATION_ID, 'PAYMOB_INTEGRATION_ID');
    requirePaymobField(validated.PAYMOB_IFRAME_ID, 'PAYMOB_IFRAME_ID');
    requirePaymobField(validated.PAYMOB_HMAC_SECRET, 'PAYMOB_HMAC_SECRET');
  }

  return validated;
}

function requiredString(
  value: unknown,
  name: string,
  required: boolean,
  fallback: string,
): string {
  const result = optionalString(value);

  if (result) {
    return result;
  }

  if (required) {
    throw new Error(`${name} is required in production`);
  }

  return fallback;
}

function stringValue(value: unknown, fallback: string): string {
  return optionalString(value) ?? fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function numberValue(value: unknown, fallback: number, name: string): number {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const result = Number(value);

  if (!Number.isFinite(result)) {
    throw new Error(`${name} must be a number`);
  }

  return result;
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  if (value === true || value === 'true') {
    return true;
  }

  if (value === false || value === 'false') {
    return false;
  }

  throw new Error('Boolean environment values must be true or false');
}

function optionalUrl(value: unknown, name: string, allowedProtocols: string[]): string | undefined {
  const result = optionalString(value);

  if (!result) {
    return undefined;
  }

  try {
    const url = new URL(result);

    if (!allowedProtocols.includes(url.protocol)) {
      throw new Error();
    }

    return result;
  } catch {
    throw new Error(`${name} must be a valid redis URL`);
  }
}

function requirePaymobField(value: string | undefined, name: string): void {
  if (!value) {
    throw new Error(`${name} is required when PAYMOB_ENABLED=true`);
  }
}
