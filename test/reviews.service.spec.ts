import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import { Review } from '../src/modules/reviews/entities/review.entity';
import { ReviewsService } from '../src/modules/reviews/reviews.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('ReviewsService', () => {
  const consumer: AuthenticatedUser = {
    id: 'consumer-1',
    email: 'consumer@example.com',
    role: UserRole.CONSUMER,
  };

  let reviewsRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    find: jest.Mock;
  };
  let ordersRepository: {
    findOne: jest.Mock;
  };
  let service: ReviewsService;

  beforeEach(() => {
    reviewsRepository = {
      create: jest.fn((input) => input as Review),
      save: jest.fn(async (review) => review),
      findOne: jest.fn(),
      find: jest.fn(),
    };
    ordersRepository = {
      findOne: jest.fn(),
    };
    service = new ReviewsService(
      reviewsRepository as unknown as Repository<Review>,
      ordersRepository as unknown as Repository<Order>,
      new I18nService(),
    );
  });

  it('creates one review for a claimed order owned by the consumer', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      consumerId: consumer.id,
      storeId: 'store-1',
      status: OrderStatus.CLAIMED,
    });
    reviewsRepository.findOne.mockResolvedValue(null);

    await expect(
      service.createReview(
        consumer,
        'order-1',
        { rating: 5, comment: 'Great rescue box' },
        'en',
      ),
    ).resolves.toMatchObject({
      orderId: 'order-1',
      consumerId: consumer.id,
      rating: 5,
      comment: 'Great rescue box',
    });
  });

  it('rejects reviews for missing orders', async () => {
    ordersRepository.findOne.mockResolvedValue(null);

    await expect(
      service.createReview(consumer, 'missing-order', { rating: 5 }, 'en'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects reviews from another consumer', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      consumerId: 'other-consumer',
      status: OrderStatus.CLAIMED,
    });

    await expect(
      service.createReview(consumer, 'order-1', { rating: 5 }, 'en'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects reviews before an order is claimed', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      consumerId: consumer.id,
      status: OrderStatus.PAID,
    });

    await expect(
      service.createReview(consumer, 'order-1', { rating: 5 }, 'ar'),
    ).rejects.toThrow(new BadRequestException('لا يمكن تقييم الطلب قبل استلامه'));
  });

  it('rejects duplicate reviews for the same order', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      consumerId: consumer.id,
      status: OrderStatus.CLAIMED,
    });
    reviewsRepository.findOne.mockResolvedValue({ id: 'review-1' });

    await expect(
      service.createReview(consumer, 'order-1', { rating: 5 }, 'en'),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
