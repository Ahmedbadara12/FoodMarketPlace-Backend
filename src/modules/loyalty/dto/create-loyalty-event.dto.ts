import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';
import { LoyaltyEventType } from '../entities/loyalty-event.entity';

export class CreateLoyaltyEventDto {
  @ApiProperty({ example: 'user-uuid' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ enum: LoyaltyEventType })
  @IsEnum(LoyaltyEventType)
  type!: LoyaltyEventType;

  @ApiProperty({ example: 25 })
  @IsInt()
  points!: number;

  @ApiProperty({ example: 'Bonus for completed pickup' })
  @IsString()
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
