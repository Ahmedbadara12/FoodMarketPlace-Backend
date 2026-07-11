import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';
import { MerchantLedgerEntryType } from '../entities/merchant-ledger-entry.entity';

export class CreateMerchantLedgerEntryDto {
  @ApiProperty({ example: 'store-uuid' })
  @IsUUID()
  storeId!: string;

  @ApiProperty({ enum: MerchantLedgerEntryType })
  @IsEnum(MerchantLedgerEntryType)
  type!: MerchantLedgerEntryType;

  @ApiProperty({ example: '-50.00' })
  @IsString()
  amount!: string;

  @ApiProperty({ example: 'Support refund deduction' })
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
