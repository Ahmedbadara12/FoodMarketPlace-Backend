import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { OrderTrackingStatus } from '../entities/order-tracking-event.entity';

export class UpdateOrderLogisticsDto {
  @ApiPropertyOptional({ enum: OrderTrackingStatus })
  @IsOptional()
  @IsEnum(OrderTrackingStatus)
  status?: OrderTrackingStatus;

  @ApiPropertyOptional({ example: 'Your order will be ready in 10 minutes' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  message?: string;

  @ApiPropertyOptional({ example: '2026-07-11T18:30:00.000Z' })
  @IsOptional()
  @IsDateString()
  estimatedReadyAt?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
