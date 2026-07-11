import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class UpdatePayoutSettingsDto {
  @ApiPropertyOptional({ example: 'bank_account' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  destinationType?: string;

  @ApiPropertyOptional({ example: '****4321' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  destinationMasked?: string;

  @ApiPropertyOptional({ example: 'weekly' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  payoutFrequency?: string;

  @ApiPropertyOptional({ example: 'store-uuid' })
  @IsOptional()
  @IsUUID()
  storeId?: string;
}
