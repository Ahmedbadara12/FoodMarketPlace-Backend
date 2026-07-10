import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, IsUUID, Matches, Max, Min } from 'class-validator';
import {
  EGYPT_LATITUDE_MAX,
  EGYPT_LATITUDE_MIN,
  EGYPT_LONGITUDE_MAX,
  EGYPT_LONGITUDE_MIN,
} from '../../../common/constants/egypt-bounds';

export class DiscoverBagsQueryDto {
  @ApiProperty({ example: 30.0444, minimum: EGYPT_LATITUDE_MIN, maximum: EGYPT_LATITUDE_MAX })
  @Type(() => Number)
  @IsNumber()
  @Min(EGYPT_LATITUDE_MIN)
  @Max(EGYPT_LATITUDE_MAX)
  lat!: number;

  @ApiProperty({ example: 31.2357, minimum: EGYPT_LONGITUDE_MIN, maximum: EGYPT_LONGITUDE_MAX })
  @Type(() => Number)
  @IsNumber()
  @Min(EGYPT_LONGITUDE_MIN)
  @Max(EGYPT_LONGITUDE_MAX)
  lng!: number;

  @ApiPropertyOptional({ example: 5, minimum: 1, maximum: 50, default: 5 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50)
  radiusKm?: number = 5;

  @ApiPropertyOptional({ example: 25, minimum: 1, maximum: 100, default: 50 })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 50;

  @ApiPropertyOptional({ example: '6f13c4e8-8d2b-4ac4-80cc-c6f73fddf4b8' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: '100.00', pattern: '^\\d{1,8}(\\.\\d{2})$' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,8}(\.\d{2})$/)
  maxPrice?: string;
}
