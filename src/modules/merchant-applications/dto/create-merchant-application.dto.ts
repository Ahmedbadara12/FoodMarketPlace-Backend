import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, IsUrl, Length, Matches, Max, Min } from 'class-validator';
import {
  EGYPT_LATITUDE_MAX,
  EGYPT_LATITUDE_MIN,
  EGYPT_LONGITUDE_MAX,
  EGYPT_LONGITUDE_MIN,
} from '../../../common/constants/egypt-bounds';

export class CreateMerchantApplicationDto {
  @ApiProperty({ example: 'Downtown Bakery' })
  @IsString()
  @Length(2, 160)
  storeName!: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/stores/downtown-bakery.png' })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @Length(1, 500)
  logoUrl?: string;

  @ApiProperty({ example: 30.0444, minimum: EGYPT_LATITUDE_MIN, maximum: EGYPT_LATITUDE_MAX })
  @IsNumber()
  @Min(EGYPT_LATITUDE_MIN)
  @Max(EGYPT_LATITUDE_MAX)
  latitude!: number;

  @ApiProperty({ example: 31.2357, minimum: EGYPT_LONGITUDE_MIN, maximum: EGYPT_LONGITUDE_MAX })
  @IsNumber()
  @Min(EGYPT_LONGITUDE_MIN)
  @Max(EGYPT_LONGITUDE_MAX)
  longitude!: number;

  @ApiProperty({ example: 'Tahrir Square, Cairo' })
  @IsString()
  @Length(5, 500)
  address!: string;

  @ApiProperty({ example: '18:00', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  pickupStart!: string;

  @ApiProperty({ example: '21:00', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  pickupEnd!: string;

  @ApiPropertyOptional({ example: 'We have fresh bread surplus every evening.' })
  @IsOptional()
  @IsString()
  @Length(5, 1000)
  message?: string;
}
