import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsObject, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { SupportTicketChannel, SupportTicketPriority } from '../entities/support-ticket.entity';

export class CreateSupportTicketDto {
  @ApiProperty({ example: 'Pickup QR failed at store' })
  @IsString()
  @MaxLength(160)
  subject!: string;

  @ApiProperty({ example: 'qr_problem' })
  @IsString()
  @MaxLength(120)
  issueType!: string;

  @ApiProperty({ enum: SupportTicketChannel, example: SupportTicketChannel.CONSUMER })
  @IsEnum(SupportTicketChannel)
  channel!: SupportTicketChannel;

  @ApiPropertyOptional({ enum: SupportTicketPriority, example: SupportTicketPriority.HIGH })
  @IsOptional()
  @IsEnum(SupportTicketPriority)
  priority?: SupportTicketPriority;

  @ApiProperty({ example: 'The merchant scanner did not accept my QR code.' })
  @IsString()
  description!: string;

  @ApiPropertyOptional({ example: 'order-uuid' })
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @ApiPropertyOptional({ example: 'store-uuid' })
  @IsOptional()
  @IsUUID()
  storeId?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
