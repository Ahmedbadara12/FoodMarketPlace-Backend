import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { NotificationCampaign } from './entities/notification-campaign.entity';
import { NotificationPreference } from './entities/notification-preference.entity';
import { NotificationRecord } from './entities/notification-record.entity';
import { NotificationSuppression } from './entities/notification-suppression.entity';
import { NotificationTemplate } from './entities/notification-template.entity';
import { NotificationGateway } from './notification.gateway';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationPreference,
      NotificationRecord,
      NotificationTemplate,
      NotificationCampaign,
      NotificationSuppression,
    ]),
    AuditModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'change-me-in-production'),
      }),
    }),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationGateway],
  exports: [NotificationsService, NotificationGateway],
})
export class NotificationsModule {}
