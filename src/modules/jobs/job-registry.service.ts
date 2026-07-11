import { Injectable, Logger } from '@nestjs/common';
import { JobHandler } from './interfaces/job-handler.interface';

@Injectable()
export class JobRegistryService {
  private readonly logger = new Logger(JobRegistryService.name);
  private readonly handlers = new Map<string, JobHandler>();

  register(handler: JobHandler): void {
    if (this.handlers.has(handler.type)) {
      this.logger.warn(`Replacing existing job handler for ${handler.type}`);
    }

    this.handlers.set(handler.type, handler);
  }

  get(type: string): JobHandler | null {
    return this.handlers.get(type) ?? null;
  }

  listTypes(): string[] {
    return Array.from(this.handlers.keys()).sort();
  }
}
