import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { NotificationCategory, NotificationChannel } from '../entities/notification-record.entity';
import { NotificationCampaignStatus } from '../entities/notification-campaign.entity';

export class CreateNotificationCampaignDto {
  @ApiProperty() @IsString() @MaxLength(180) name!: string;
  @ApiProperty({ enum: NotificationChannel }) @IsEnum(NotificationChannel) channel!: NotificationChannel;
  @ApiProperty({ enum: NotificationCategory }) @IsEnum(NotificationCategory) category!: NotificationCategory;
  @ApiPropertyOptional({ enum: NotificationCampaignStatus }) @IsOptional() @IsEnum(NotificationCampaignStatus) status?: NotificationCampaignStatus;
  @ApiProperty() @IsString() @MaxLength(180) titleEn!: string;
  @ApiProperty() @IsString() @MaxLength(180) titleAr!: string;
  @ApiProperty() @IsString() bodyEn!: string;
  @ApiProperty() @IsString() bodyAr!: string;
  @ApiPropertyOptional({ type: Object }) @IsOptional() @IsObject() audienceRules?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsDateString() scheduledFor?: string;
}
