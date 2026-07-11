import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permission } from '../auth/permissions/permissions';
import { CreateJobDto } from './dto/create-job.dto';
import { ListJobsQueryDto } from './dto/list-jobs-query.dto';
import { JobQueue } from './entities/job-queue.entity';
import { JobsService } from './jobs.service';

@ApiTags('jobs')
@ApiBearerAuth()
@Controller('admin/jobs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  @Permissions(Permission.JOBS_READ)
  @ApiOperation({ summary: 'Admin list queued jobs' })
  @ApiEnvelopeOk()
  listJobs(@Query() query: ListJobsQueryDto): Promise<PaginatedResult<JobQueue>> {
    return this.jobsService.listJobs(query);
  }

  @Get('stats')
  @Permissions(Permission.JOBS_READ)
  @ApiOperation({ summary: 'Admin job queue stats' })
  @ApiEnvelopeOk()
  getStats(): Promise<Record<string, unknown>> {
    return this.jobsService.getStats();
  }

  @Post()
  @Permissions(Permission.JOBS_MANAGE)
  @ApiOperation({ summary: 'Admin enqueue a job manually' })
  @ApiEnvelopeCreated()
  enqueue(@Body() dto: CreateJobDto): Promise<JobQueue> {
    return this.jobsService.enqueue(dto);
  }

  @Post(':jobId/retry')
  @Permissions(Permission.JOBS_MANAGE)
  @ApiOperation({ summary: 'Admin retry a failed job' })
  @ApiEnvelopeOk()
  retry(@Param('jobId') jobId: string): Promise<JobQueue | null> {
    return this.jobsService.retryJob(jobId);
  }
}
