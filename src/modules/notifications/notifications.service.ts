import { Injectable, Logger } from '@nestjs/common';
import { NotificationResult, NotificationUser } from './interfaces/notification-result.interface';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async sendPasswordReset(user: NotificationUser, resetToken: string): Promise<NotificationResult> {
    this.logger.log(
      `Password reset notification queued for ${user.email}. Development token: ${resetToken}`,
    );

    return { queued: true };
  }
}
