import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class ClaimOrderDto {
  @ApiProperty({ example: 'qr-secret-from-order-response' })
  @IsString()
  @Length(8, 128)
  qrCodeSecret!: string;
}
