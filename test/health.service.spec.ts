import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { HealthService } from '../src/modules/health/health.service';

describe('HealthService', () => {
  function dataSource(query: jest.Mock): DataSource {
    return { query } as unknown as DataSource;
  }

  it('reports the API process as healthy', () => {
    const service = new HealthService(dataSource(jest.fn()));

    const result = service.getHealth();

    expect(result).toEqual({
      status: 'ok',
      uptime: expect.any(Number),
      timestamp: expect.any(String),
    });
    expect(result.uptime).toBeGreaterThanOrEqual(0);
  });

  it('reports readiness when PostgreSQL accepts a ping query', async () => {
    const query = jest.fn().mockResolvedValue([{ '?column?': 1 }]);
    const service = new HealthService(dataSource(query));

    await expect(service.getReadiness()).resolves.toEqual({
      status: 'ready',
      database: 'ok',
      timestamp: expect.any(String),
    });
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('fails readiness when PostgreSQL is unavailable', async () => {
    const service = new HealthService(dataSource(jest.fn().mockRejectedValue(new Error('connection refused'))));

    await expect(service.getReadiness()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
