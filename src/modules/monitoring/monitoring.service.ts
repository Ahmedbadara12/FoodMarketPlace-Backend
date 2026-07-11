import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import Redis from 'ioredis';
import { DataSource, Repository } from 'typeorm';
import { JobsService } from '../jobs/jobs.service';
import { JobQueue, JobStatus } from '../jobs/entities/job-queue.entity';
import { NotificationRecord, NotificationDeliveryStatus } from '../notifications/entities/notification-record.entity';
import { Payment, PaymentStatus } from '../payments/entities/payment.entity';
import { SupportTicket, SupportTicketStatus } from '../support/entities/support-ticket.entity';
import { AlertRule } from './entities/alert-rule.entity';
import { IncidentStatus, SystemIncident } from './entities/system-incident.entity';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { CreateSystemIncidentDto } from './dto/create-system-incident.dto';

@Injectable()
export class MonitoringService {
  private readonly startedAt = Date.now();
  private readonly redis: Redis | null;

  constructor(
    private readonly dataSource: DataSource,
    private readonly jobsService: JobsService,
    configService: ConfigService,
    @InjectRepository(JobQueue)
    private readonly jobsRepository: Repository<JobQueue>,
    @InjectRepository(NotificationRecord)
    private readonly notificationsRepository: Repository<NotificationRecord>,
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
    @InjectRepository(SupportTicket)
    private readonly supportTicketsRepository: Repository<SupportTicket>,
    @InjectRepository(SystemIncident)
    private readonly incidentsRepository: Repository<SystemIncident>,
    @InjectRepository(AlertRule)
    private readonly alertRulesRepository: Repository<AlertRule>,
  ) {
    const redisUrl = configService.get<string>('REDIS_URL');
    this.redis = redisUrl ? new Redis(redisUrl, { lazyConnect: true, maxRetriesPerRequest: 1 }) : null;
  }

  async getSystemOverview(): Promise<Record<string, unknown>> {
    const [database, redis, jobs, notifications, payments, support, incidents] = await Promise.all([
      this.getDatabaseHealth(),
      this.getRedisHealth(),
      this.getJobQueueMonitor(),
      this.getNotificationDeliveryMonitor(),
      this.getPaymentsHealth(),
      this.getSupportReliability(),
      this.listIncidents(),
    ]);

    return {
      api: {
        status: 'ok',
        uptimeSeconds: Math.floor((Date.now() - this.startedAt) / 1000),
      },
      database,
      redis,
      jobs: {
        pending: jobs.pendingCount,
        failed: jobs.failedCount,
        oldestPendingAgeSeconds: jobs.oldestPendingAgeSeconds,
      },
      notifications: {
        failureRate: notifications.failureRate,
        failedCount: notifications.failedCount,
      },
      payments: {
        failedPayments: payments.failedPayments,
        refundAnomalies: payments.refundAnomalies,
      },
      support: {
        openTickets: support.openTickets,
        slaRiskTickets: support.slaRiskTickets,
      },
      incidents: {
        activeCount: incidents.filter((incident) => incident.status === IncidentStatus.ACTIVE).length,
        latest: incidents.slice(0, 5),
      },
    };
  }

  async getJobQueueMonitor(): Promise<Record<string, unknown>> {
    const [pendingCount, runningCount, failedCount, completedCount, oldestPending] = await Promise.all([
      this.jobsRepository.count({ where: { status: JobStatus.PENDING } }),
      this.jobsRepository.count({ where: { status: JobStatus.RUNNING } }),
      this.jobsRepository.count({ where: { status: JobStatus.FAILED } }),
      this.jobsRepository.count({ where: { status: JobStatus.COMPLETED } }),
      this.jobsRepository.findOne({ where: { status: JobStatus.PENDING }, order: { runAt: 'ASC' } }),
    ]);

    return {
      ...(await this.jobsService.getStats()),
      pendingCount,
      runningCount,
      failedCount,
      completedCount,
      oldestPendingAgeSeconds: oldestPending ? Math.max(0, Math.floor((Date.now() - oldestPending.runAt.getTime()) / 1000)) : 0,
    };
  }

  async getNotificationDeliveryMonitor(): Promise<Record<string, unknown>> {
    const records = await this.notificationsRepository.find();
    const total = records.length;
    const failed = records.filter((record) => record.deliveryStatus === NotificationDeliveryStatus.FAILED).length;
    const suppressed = records.filter((record) => record.deliveryStatus === NotificationDeliveryStatus.SUPPRESSED).length;
    const delivered = records.filter((record) => record.deliveryStatus === NotificationDeliveryStatus.DELIVERED).length;

    return {
      totalCount: total,
      deliveredCount: delivered,
      failedCount: failed,
      suppressedCount: suppressed,
      failureRate: total === 0 ? 0 : Number(((failed / total) * 100).toFixed(2)),
      suppressionRate: total === 0 ? 0 : Number(((suppressed / total) * 100).toFixed(2)),
      byChannel: this.group(records.map((record) => record.channel)),
    };
  }

  async getPaymentsHealth(): Promise<Record<string, unknown>> {
    const payments = await this.paymentsRepository.find();
    const failedPayments = payments.filter((payment) => payment.status === PaymentStatus.FAILED).length;
    const refunded = payments.filter((payment) => payment.status === PaymentStatus.REFUNDED).length;
    const total = payments.length;

    return {
      totalPayments: total,
      failedPayments,
      failedRate: total === 0 ? 0 : Number(((failedPayments / total) * 100).toFixed(2)),
      refundedPayments: refunded,
      refundAnomalies: refunded > failedPayments ? refunded - failedPayments : 0,
      providerMix: this.group(payments.map((payment) => payment.provider)),
    };
  }

  async getSupportReliability(): Promise<Record<string, unknown>> {
    const tickets = await this.supportTicketsRepository.find();
    const openTickets = tickets.filter((ticket) =>
      [SupportTicketStatus.OPEN, SupportTicketStatus.PENDING].includes(ticket.status),
    );
    const now = Date.now();
    const slaRiskTickets = openTickets.filter((ticket) => now - ticket.createdAt.getTime() > 24 * 60 * 60 * 1000).length;

    return {
      totalTickets: tickets.length,
      openTickets: openTickets.length,
      slaRiskTickets,
      statusMix: this.group(tickets.map((ticket) => ticket.status)),
      priorityMix: this.group(tickets.map((ticket) => ticket.priority)),
    };
  }

  async getInfrastructureDetail(): Promise<Record<string, unknown>> {
    const [database, redis, jobs] = await Promise.all([
      this.getDatabaseHealth(),
      this.getRedisHealth(),
      this.getJobQueueMonitor(),
    ]);

    return {
      database,
      redis,
      scheduler: {
        jobsEnabled: jobs.enabled,
        registeredHandlers: jobs.registeredHandlers,
      },
    };
  }

  async listIncidents(): Promise<SystemIncident[]> {
    return this.incidentsRepository.find({ order: { createdAt: 'DESC' } });
  }

  async createIncident(dto: CreateSystemIncidentDto): Promise<SystemIncident> {
    const incident = this.incidentsRepository.create({
      title: dto.title,
      summary: dto.summary,
      severity: dto.severity,
      status: dto.status ?? IncidentStatus.ACTIVE,
      impactedModules: dto.impactedModules ?? null,
      resolutionNote: dto.resolutionNote ?? null,
      resolvedAt: dto.status === IncidentStatus.RESOLVED ? new Date() : null,
    });
    return this.incidentsRepository.save(incident);
  }

  async listAlertRules(): Promise<AlertRule[]> {
    return this.alertRulesRepository.find({ order: { createdAt: 'DESC' } });
  }

  async createAlertRule(dto: CreateAlertRuleDto): Promise<AlertRule> {
    const rule = this.alertRulesRepository.create({
      ...dto,
      escalationTarget: dto.escalationTarget ?? null,
      isActive: dto.isActive ?? true,
    });
    return this.alertRulesRepository.save(rule);
  }

  private async getDatabaseHealth(): Promise<Record<string, unknown>> {
    const started = Date.now();
    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'ok',
        latencyMs: Date.now() - started,
      };
    } catch {
      return {
        status: 'down',
        latencyMs: null,
      };
    }
  }

  private async getRedisHealth(): Promise<Record<string, unknown>> {
    if (!this.redis) {
      return { status: 'not_configured', latencyMs: null };
    }

    const started = Date.now();
    try {
      await this.redis.ping();
      return {
        status: 'ok',
        latencyMs: Date.now() - started,
      };
    } catch {
      return {
        status: 'down',
        latencyMs: null,
      };
    }
  }

  private group(values: string[]): Record<string, number> {
    return values.reduce<Record<string, number>>((acc, value) => {
      acc[value] = (acc[value] ?? 0) + 1;
      return acc;
    }, {});
  }
}
