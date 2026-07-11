import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobsModule } from '../jobs/jobs.module';
import { JobQueue } from '../jobs/entities/job-queue.entity';
import { NotificationRecord } from '../notifications/entities/notification-record.entity';
import { Payment } from '../payments/entities/payment.entity';
import { SupportTicket } from '../support/entities/support-ticket.entity';
import { AlertRule } from './entities/alert-rule.entity';
import { SystemIncident } from './entities/system-incident.entity';
import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      JobQueue,
      NotificationRecord,
      Payment,
      SupportTicket,
      SystemIncident,
      AlertRule,
    ]),
    JobsModule,
  ],
  controllers: [MonitoringController],
  providers: [MonitoringService],
})
export class MonitoringModule {}
