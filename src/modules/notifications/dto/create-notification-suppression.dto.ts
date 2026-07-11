import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, IsUUID, MaxLength } from 'class-validator';
import { NotificationChannel } from '../entities/notification-record.entity';

export class CreateNotificationSuppressionDto {
  @ApiProperty() @IsUUID() userId!: string;
  @ApiProperty({ enum: NotificationChannel }) @IsEnum(NotificationChannel) channel!: NotificationChannel;
  @ApiProperty() @IsString() @MaxLength(255) reason!: string;
}
