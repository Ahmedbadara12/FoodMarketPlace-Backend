import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, Matches } from 'class-validator';

export class UpdateNotificationPreferencesDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() orderUpdatesPush?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() pickupRemindersPush?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() supportRepliesPush?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() rewardActivityPush?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() referralUpdatesPush?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() promotionsPush?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() orderUpdatesSms?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() supportRepliesSms?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() promotionsSms?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() orderUpdatesEmail?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() supportRepliesEmail?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() promotionsEmail?: boolean;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{2}:\d{2}$/) quietHoursStart?: string | null;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{2}:\d{2}$/) quietHoursEnd?: string | null;
}
