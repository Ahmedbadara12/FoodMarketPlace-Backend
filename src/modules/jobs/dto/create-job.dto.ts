import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsObject, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateJobDto {
  @ApiProperty({ example: 'notifications.send_campaign' })
  @IsString()
  @MaxLength(120)
  type!: string;

  @ApiProperty({ type: Object })
  @IsObject()
  payload!: Record<string, unknown>;

  @ApiPropertyOptional({ example: '2026-07-12T10:00:00.000Z' })
  @IsOptional()
  @IsString()
  runAt?: string;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxAttempts?: number;

  @ApiPropertyOptional({ example: 'campaign:ramadan:segment-a' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  dedupeKey?: string;
}
