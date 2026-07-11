import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class RejectMerchantApplicationDto {
  @ApiPropertyOptional({ example: 'Please upload a clear storefront logo and accurate pickup address.' })
  @IsOptional()
  @IsString()
  @Length(3, 1000)
  adminNote?: string;
}
