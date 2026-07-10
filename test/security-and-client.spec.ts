import { readFileSync } from 'fs';
import { applySecurityConfig } from '../src/config/security.config';

describe('security and frontend client generation', () => {
  it('registers helmet and disables x-powered-by on the Nest app', () => {
    const app = {
      use: jest.fn(),
      disable: jest.fn(),
    };

    applySecurityConfig(app);

    expect(app.disable).toHaveBeenCalledWith('x-powered-by');
    expect(app.use).toHaveBeenCalledTimes(1);
  });

  it('adds scripts to generate shared TypeScript API clients', () => {
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts['client:generate']).toBe(
      'npm run openapi:export && openapi-typescript openapi/openapi.json -o frontend-client/api-types.ts',
    );
  });
});
