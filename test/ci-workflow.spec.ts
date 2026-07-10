import { existsSync, readFileSync } from 'fs';

describe('CI workflow', () => {
  it('runs the production verification gates on pull requests and main', () => {
    const workflowPath = '.github/workflows/ci.yml';

    expect(existsSync(workflowPath)).toBe(true);

    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toContain('pull_request:');
    expect(workflow).toContain('branches: [main]');
    expect(workflow).toContain('postgres:');
    expect(workflow).toContain('redis:');
    expect(workflow).toContain('npm ci');
    expect(workflow).toContain('npm run build');
    expect(workflow).toContain('npm test -- --runInBand');
    expect(workflow).toContain('npm run test:e2e');
    expect(workflow).toContain('npm audit --audit-level=moderate');
    expect(workflow).toContain('npm run client:generate');
    expect(workflow).toContain('git diff --exit-code -- openapi/openapi.json frontend-client/api-types.ts');
  });
});
