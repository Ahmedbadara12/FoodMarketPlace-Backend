import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/pagination/pagination-query.dto';
import { MerchantApplicationStatus } from '../entities/merchant-application.entity';

export class ListMerchantApplicationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: MerchantApplicationStatus, example: MerchantApplicationStatus.PENDING })
  @IsOptional()
  @IsEnum(MerchantApplicationStatus)
  status?: MerchantApplicationStatus;
}
