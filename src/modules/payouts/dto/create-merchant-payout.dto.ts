import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { MerchantPayoutStatus } from '../entities/merchant-payout.entity';

export class CreateMerchantPayoutDto {
  @ApiProperty({ example: 'store-uuid' })
  @IsUUID()
  storeId!: string;

  @ApiProperty({ example: '750.00' })
  @IsString()
  amount!: string;

  @ApiPropertyOptional({ enum: MerchantPayoutStatus })
  @IsOptional()
  @IsEnum(MerchantPayoutStatus)
  status?: MerchantPayoutStatus;

  @ApiPropertyOptional({ example: 'weekly' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  payoutFrequency?: string;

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

  @ApiPropertyOptional({ example: 'Manual weekly payout for Downtown Cairo' })
  @IsOptional()
  @IsString()
  note?: string;
}
