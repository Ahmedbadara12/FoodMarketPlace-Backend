import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { Review } from './entities/review.entity';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post('orders/:orderId/review')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consumer reviews a claimed order once' })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSUMER)
  createReview(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderId') orderId: string,
    @Body() dto: CreateReviewDto,
    @Language() language: SupportedLanguage,
  ): Promise<Review> {
    return this.reviewsService.createReview(user, orderId, dto, language);
  }

  @Get('merchant-stores/:storeId/reviews')
  @ApiOperation({ summary: 'List reviews for a merchant store' })
  @ApiEnvelopeOk()
  listForStore(@Param('storeId') storeId: string): Promise<Review[]> {
    return this.reviewsService.listForStore(storeId);
  }
}
