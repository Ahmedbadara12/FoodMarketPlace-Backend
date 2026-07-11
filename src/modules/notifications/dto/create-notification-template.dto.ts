import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { NotificationCategory, NotificationChannel } from '../entities/notification-record.entity';

export class CreateNotificationTemplateDto {
  @ApiProperty() @IsString() @MaxLength(120) key!: string;
  @ApiProperty() @IsString() @MaxLength(160) name!: string;
  @ApiProperty({ enum: NotificationCategory }) @IsEnum(NotificationCategory) category!: NotificationCategory;
  @ApiProperty({ enum: NotificationChannel }) @IsEnum(NotificationChannel) channel!: NotificationChannel;
  @ApiProperty() @IsString() @MaxLength(180) titleEn!: string;
  @ApiProperty() @IsString() @MaxLength(180) titleAr!: string;
  @ApiProperty() @IsString() bodyEn!: string;
  @ApiProperty() @IsString() bodyAr!: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() variables?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
