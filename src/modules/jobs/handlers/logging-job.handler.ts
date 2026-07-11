import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { JobRegistryService } from '../job-registry.service';
import { JobHandler } from '../interfaces/job-handler.interface';

@Injectable()
export class LoggingJobHandler implements JobHandler, OnModuleInit {
  readonly type = 'system.log';
  private readonly logger = new Logger(LoggingJobHandler.name);

  constructor(private readonly registry: JobRegistryService) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async handle(payload: Record<string, unknown>): Promise<void> {
    this.logger.log(`Processed job payload: ${JSON.stringify(payload)}`);
  }
}
