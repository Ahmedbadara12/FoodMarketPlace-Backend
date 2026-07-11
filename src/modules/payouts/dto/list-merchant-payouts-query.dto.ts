import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto';
import { MerchantPayoutStatus } from '../entities/merchant-payout.entity';

export class ListMerchantPayoutsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: MerchantPayoutStatus })
  @IsOptional()
  @IsEnum(MerchantPayoutStatus)
  status?: MerchantPayoutStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  storeId?: string;
}
