import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LessThanOrEqual, Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { CreateJobDto } from './dto/create-job.dto';
import { ListJobsQueryDto } from './dto/list-jobs-query.dto';
import { JobQueue, JobStatus } from './entities/job-queue.entity';
import { JobRegistryService } from './job-registry.service';

const DEFAULT_RETRY_DELAY_MS = 60_000;

@Injectable()
export class JobsService implements OnModuleInit {
  private readonly logger = new Logger(JobsService.name);
  private readonly queueEnabled: boolean;

  constructor(
    @InjectRepository(JobQueue)
    private readonly jobsRepository: Repository<JobQueue>,
    private readonly registry: JobRegistryService,
    configService: ConfigService,
  ) {
    this.queueEnabled = configService.get<string>('JOBS_ENABLED', 'true') !== 'false';
  }

  onModuleInit(): void {
    this.logger.log(`Jobs module initialized. Registered handlers: ${this.registry.listTypes().join(', ') || 'none'}`);
  }

  async enqueue(dto: CreateJobDto): Promise<JobQueue> {
    if (dto.dedupeKey) {
      const existing = await this.jobsRepository.findOne({
        where: [
          { dedupeKey: dto.dedupeKey, status: JobStatus.PENDING },
          { dedupeKey: dto.dedupeKey, status: JobStatus.RUNNING },
        ],
      });
      if (existing) {
        return existing;
      }
    }

    const job = this.jobsRepository.create({
      type: dto.type,
      payload: dto.payload,
      attempts: 0,
      maxAttempts: dto.maxAttempts ?? 3,
      runAt: dto.runAt ? new Date(dto.runAt) : new Date(),
      status: JobStatus.PENDING,
      lockedAt: null,
      completedAt: null,
      lastError: null,
      dedupeKey: dto.dedupeKey ?? null,
    });

    return this.jobsRepository.save(job);
  }

  async listJobs(query: ListJobsQueryDto = {}): Promise<PaginatedResult<JobQueue>> {
    const { page, limit, skip } = normalizePagination(query);
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
    };
    const [items, totalItems] = await this.jobsRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return toPaginatedResult(items, totalItems, page, limit);
  }

  async getStats(): Promise<Record<string, unknown>> {
    const jobs = await this.jobsRepository.find();
    const counts = jobs.reduce<Record<string, number>>((acc, job) => {
      acc[job.status] = (acc[job.status] ?? 0) + 1;
      return acc;
    }, {});

    return {
      enabled: this.queueEnabled,
      totalJobs: jobs.length,
      counts,
      registeredHandlers: this.registry.listTypes(),
    };
  }

  async retryJob(jobId: string): Promise<JobQueue | null> {
    const job = await this.jobsRepository.findOne({ where: { id: jobId } });
    if (!job) {
      return null;
    }

    job.status = JobStatus.PENDING;
    job.runAt = new Date();
    job.lockedAt = null;
    job.lastError = null;
    return this.jobsRepository.save(job);
  }

  @Cron(CronExpression.EVERY_10_SECONDS)
  async processDueJobs(): Promise<void> {
    if (!this.queueEnabled) {
      return;
    }

    const dueJobs = await this.jobsRepository.find({
      where: {
        status: JobStatus.PENDING,
        runAt: LessThanOrEqual(new Date()),
      },
      order: { runAt: 'ASC' },
      take: 10,
    });

    for (const job of dueJobs) {
      await this.processJob(job);
    }
  }

  private async processJob(job: JobQueue): Promise<void> {
    const handler = this.registry.get(job.type);

    if (!handler) {
      job.status = JobStatus.FAILED;
      job.lastError = `No handler registered for ${job.type}`;
      await this.jobsRepository.save(job);
      return;
    }

    job.status = JobStatus.RUNNING;
    job.lockedAt = new Date();
    job.attempts += 1;
    await this.jobsRepository.save(job);

    try {
      await handler.handle(job.payload);
      job.status = JobStatus.COMPLETED;
      job.completedAt = new Date();
      job.lastError = null;
      await this.jobsRepository.save(job);
    } catch (error) {
      const canRetry = job.attempts < job.maxAttempts;
      job.status = canRetry ? JobStatus.PENDING : JobStatus.FAILED;
      job.runAt = canRetry ? new Date(Date.now() + DEFAULT_RETRY_DELAY_MS * job.attempts) : job.runAt;
      job.lastError = String(error);
      job.lockedAt = null;
      await this.jobsRepository.save(job);
      this.logger.warn(`Job ${job.id} failed: ${String(error)}`);
    }
  }
}
