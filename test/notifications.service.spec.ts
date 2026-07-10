import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { OrderStatus } from '../src/modules/orders/entities/order.entity';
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

  it('forwards order status changes to the realtime gateway', () => {
    const gateway = {
      emitOrderStatusChanged: jest.fn(),
    };
    const service = new NotificationsService(gateway as never);
    const event = {
      orderId: 'order-1',
      consumerId: 'consumer-1',
      previousStatus: OrderStatus.PENDING,
      status: OrderStatus.PAID,
      message: 'Order paid and ready for pickup',
      timestamp: '2026-07-10T12:00:00.000Z',
    };

    service.emitOrderStatusChanged(event);

    expect(gateway.emitOrderStatusChanged).toHaveBeenCalledWith(event);
  });
});
