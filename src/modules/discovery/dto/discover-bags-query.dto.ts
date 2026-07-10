import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import {
  EGYPT_LATITUDE_MAX,
  EGYPT_LATITUDE_MIN,
  EGYPT_LONGITUDE_MAX,
  EGYPT_LONGITUDE_MIN,
} from '../../../common/constants/egypt-bounds';
import { SurpriseBagCategory } from '../../surprise-bags/entities/surprise-bag.entity';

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

  @ApiPropertyOptional({ enum: SurpriseBagCategory, example: SurpriseBagCategory.BAKERY })
  @IsOptional()
  @IsEnum(SurpriseBagCategory)
  category?: SurpriseBagCategory;

  @ApiPropertyOptional({ example: '100.00', pattern: '^\\d{1,8}(\\.\\d{2})$' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,8}(\.\d{2})$/)
  maxPrice?: string;
}
