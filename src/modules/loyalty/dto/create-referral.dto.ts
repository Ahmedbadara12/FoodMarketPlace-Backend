import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateReferralDto {
  @ApiProperty({ example: 'EL7A2HA123' })
  @IsString()
  @MaxLength(32)
  referralCode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  referredUserId?: string;
}
