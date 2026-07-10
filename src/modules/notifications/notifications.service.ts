import { Injectable, Logger } from '@nestjs/common';
import { OrderStatusEvent } from './interfaces/order-status-event.interface';
import { NotificationGateway } from './notification.gateway';
import { NotificationResult, NotificationUser } from './interfaces/notification-result.interface';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly notificationGateway?: NotificationGateway) {}

  async sendPasswordReset(user: NotificationUser, resetToken: string): Promise<NotificationResult> {
    this.logger.log(
      `Password reset notification queued for ${user.email}. Development token: ${resetToken}`,
    );

    return { queued: true };
  }

  emitOrderStatusChanged(event: OrderStatusEvent): void {
    this.notificationGateway?.emitOrderStatusChanged(event);
  }
}
