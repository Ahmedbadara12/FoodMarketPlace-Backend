import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class ConfirmPaymentDto {
  @ApiPropertyOptional({ example: 'paymob-transaction-12345' })
  @IsOptional()
  @IsString()
  @Length(1, 160)
  providerReference?: string;
}
