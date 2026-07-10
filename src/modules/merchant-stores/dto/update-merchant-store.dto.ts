import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString, IsUrl, Length, Matches, Max, Min } from 'class-validator';
import {
  EGYPT_LATITUDE_MAX,
  EGYPT_LATITUDE_MIN,
  EGYPT_LONGITUDE_MAX,
  EGYPT_LONGITUDE_MIN,
} from '../../../common/constants/egypt-bounds';

export class UpdateMerchantStoreDto {
  @ApiPropertyOptional({ example: 'Zamalek Bakery' })
  @IsOptional()
  @IsString()
  @Length(2, 160)
  storeName?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/stores/zamalek-bakery.png' })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @Length(1, 500)
  logoUrl?: string | null;

  @ApiPropertyOptional({ example: 30.0444, minimum: EGYPT_LATITUDE_MIN, maximum: EGYPT_LATITUDE_MAX })
  @IsOptional()
  @IsNumber()
  @Min(EGYPT_LATITUDE_MIN)
  @Max(EGYPT_LATITUDE_MAX)
  latitude?: number;

  @ApiPropertyOptional({ example: 31.2357, minimum: EGYPT_LONGITUDE_MIN, maximum: EGYPT_LONGITUDE_MAX })
  @IsOptional()
  @IsNumber()
  @Min(EGYPT_LONGITUDE_MIN)
  @Max(EGYPT_LONGITUDE_MAX)
  longitude?: number;

  @ApiPropertyOptional({ example: '26 July Corridor, Zamalek, Cairo' })
  @IsOptional()
  @IsString()
  @Length(5, 500)
  address?: string;

  @ApiPropertyOptional({ example: '18:00', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  pickupStart?: string;

  @ApiPropertyOptional({ example: '21:00', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  pickupEnd?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;
}
