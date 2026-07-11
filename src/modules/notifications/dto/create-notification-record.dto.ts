import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsObject, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
} from '../entities/notification-record.entity';

export class CreateNotificationRecordDto {
  @ApiProperty() @IsUUID() userId!: string;
  @ApiProperty({ enum: NotificationChannel }) @IsEnum(NotificationChannel) channel!: NotificationChannel;
  @ApiProperty({ enum: NotificationCategory }) @IsEnum(NotificationCategory) category!: NotificationCategory;
  @ApiPropertyOptional({ enum: NotificationDeliveryStatus }) @IsOptional() @IsEnum(NotificationDeliveryStatus) deliveryStatus?: NotificationDeliveryStatus;
  @ApiProperty() @IsString() @MaxLength(180) title!: string;
  @ApiProperty() @IsString() body!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(255) deepLink?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) templateKey?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() campaignId?: string;
  @ApiPropertyOptional({ type: Object }) @IsOptional() @IsObject() metadata?: Record<string, unknown>;
}
