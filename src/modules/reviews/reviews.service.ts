import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { Review } from './entities/review.entity';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewsRepository: Repository<Review>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly i18n: I18nService,
  ) {}

  async createReview(
    user: AuthenticatedUser,
    orderId: string,
    dto: CreateReviewDto,
    language: SupportedLanguage = 'en',
  ): Promise<Review> {
    const order = await this.ordersRepository.findOne({ where: { id: orderId } });

    if (!order) {
      throw new NotFoundException(this.i18n.translate('order.notFound', language));
    }

    if (order.consumerId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('review.forbidden', language));
    }

    if (order.status !== OrderStatus.CLAIMED) {
      throw new BadRequestException(this.i18n.translate('review.orderNotClaimed', language));
    }

    const existingReview = await this.reviewsRepository.findOne({ where: { orderId } });

    if (existingReview) {
      throw new ConflictException(this.i18n.translate('review.duplicate', language));
    }

    const review = this.reviewsRepository.create({
      orderId,
      consumerId: user.id,
      rating: dto.rating,
      comment: dto.comment ?? null,
    });

    return this.reviewsRepository.save(review);
  }

  async listForStore(storeId: string): Promise<Review[]> {
    return this.reviewsRepository.find({
      where: { order: { storeId } },
      relations: { consumer: true, order: true },
      order: { createdAt: 'DESC' },
    });
  }
}
