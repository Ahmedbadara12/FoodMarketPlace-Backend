import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobQueue } from './entities/job-queue.entity';
import { LoggingJobHandler } from './handlers/logging-job.handler';
import { JobsController } from './jobs.controller';
import { JobRegistryService } from './job-registry.service';
import { JobsService } from './jobs.service';

@Module({
  imports: [TypeOrmModule.forFeature([JobQueue])],
  controllers: [JobsController],
  providers: [JobsService, JobRegistryService, LoggingJobHandler],
  exports: [JobsService, JobRegistryService],
})
export class JobsModule {}
