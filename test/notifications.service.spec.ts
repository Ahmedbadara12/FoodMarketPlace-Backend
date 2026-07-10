import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('NotificationsService', () => {
  it('records password reset notifications without exposing provider-specific code', async () => {
    const service = new NotificationsService();

    await expect(
      service.sendPasswordReset(
        {
          id: 'user-1',
          email: 'mona@example.com',
          name: 'Mona Merchant',
          role: UserRole.MERCHANT,
        },
        'raw-token',
      ),
    ).resolves.toEqual({ queued: true });
  });
});
