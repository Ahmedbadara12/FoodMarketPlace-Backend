import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID } from 'class-validator';
import { PaymentProvider } from '../entities/payment.entity';

export class CreatePaymentDto {
  @ApiProperty({ example: '9b8f7fd4-1d8b-4f44-a870-7b3a096a6a5d' })
  @IsUUID()
  orderId!: string;

  @ApiProperty({ enum: PaymentProvider, example: PaymentProvider.PAYMOB })
  @IsEnum(PaymentProvider)
  provider!: PaymentProvider;
}
