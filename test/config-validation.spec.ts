import { validateEnvironment } from '../src/config/env.validation';

describe('environment validation', () => {
  const validProductionEnv = {
    NODE_ENV: 'production',
    PORT: '3000',
    DATABASE_HOST: 'postgres',
    DATABASE_PORT: '5432',
    DATABASE_USER: 'postgres',
    DATABASE_PASSWORD: 'postgres',
    DATABASE_NAME: 'food_rescue_marketplace',
    DATABASE_SSL: 'false',
    JWT_SECRET: 'prod-secret-with-at-least-thirty-two-chars',
    JWT_EXPIRES_IN: '15m',
    REDIS_URL: 'redis://redis:6379',
    CORS_ORIGINS: 'https://admin.foodrescue.eg,https://app.foodrescue.eg',
  };

  it('allows development defaults without requiring production-only secrets', () => {
    expect(validateEnvironment({ NODE_ENV: 'development' })).toMatchObject({
      NODE_ENV: 'development',
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: 5432,
      DATABASE_SSL: false,
      JWT_EXPIRES_IN: '15m',
    });
  });

  it('rejects production startup when required variables are missing', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'production' })).toThrow(
      /DATABASE_HOST/,
    );
  });

  it('rejects weak production JWT secrets', () => {
    expect(() =>
      validateEnvironment({
        ...validProductionEnv,
        JWT_SECRET: 'short-secret',
      }),
    ).toThrow(/JWT_SECRET must be at least 32 characters/);
  });

  it('rejects invalid Redis URLs', () => {
    expect(() =>
      validateEnvironment({
        ...validProductionEnv,
        REDIS_URL: 'not-a-url',
      }),
    ).toThrow(/REDIS_URL must be a valid redis URL/);
  });

  it('requires Paymob config when Paymob is enabled', () => {
    expect(() =>
      validateEnvironment({
        ...validProductionEnv,
        PAYMOB_ENABLED: 'true',
      }),
    ).toThrow(/PAYMOB_API_KEY/);
  });

  it('accepts complete production config', () => {
    expect(validateEnvironment(validProductionEnv)).toMatchObject({
      NODE_ENV: 'production',
      DATABASE_PORT: 5432,
      DATABASE_SSL: false,
      JWT_SECRET: validProductionEnv.JWT_SECRET,
      REDIS_URL: validProductionEnv.REDIS_URL,
    });
  });
});
