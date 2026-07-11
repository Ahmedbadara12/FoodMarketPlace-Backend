import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';

export class RedeemRewardDto {
  @ApiProperty({ example: 50 })
  @IsInt()
  @Min(1)
  points!: number;

  @ApiProperty({ example: 'Redeemed free delivery reward' })
  @IsString()
  description!: string;
}
