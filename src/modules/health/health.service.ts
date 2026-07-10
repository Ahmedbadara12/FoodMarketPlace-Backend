import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { HealthResponse, ReadinessResponse } from './interfaces/health-response.interface';

@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  getHealth(): HealthResponse {
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }

  async getReadiness(): Promise<ReadinessResponse> {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException('Database is unavailable');
    }

    return {
      status: 'ready',
      database: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
