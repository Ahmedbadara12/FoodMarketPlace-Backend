import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsISO8601, IsInt, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';
import { SurpriseBagCategory } from '../entities/surprise-bag.entity';

export class CreateSurpriseBagDto {
  @ApiProperty({ example: 'Evening bakery box' })
  @IsString()
  @Length(2, 160)
  title!: string;

  @ApiPropertyOptional({ example: 'A mixed box of fresh pastries and bread from today.' })
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  description?: string;

  @ApiPropertyOptional({ example: '/uploads/bag-image.webp' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  imageUrl?: string;

  @ApiProperty({ enum: SurpriseBagCategory, example: SurpriseBagCategory.BAKERY })
  @IsEnum(SurpriseBagCategory)
  category!: SurpriseBagCategory;

  @ApiProperty({ example: '180.00', pattern: '^\\d{1,8}(\\.\\d{2})$' })
  @IsString()
  @Matches(/^\d{1,8}(\.\d{2})$/)
  originalPrice!: string;

  @ApiProperty({ example: '75.00', pattern: '^\\d{1,8}(\\.\\d{2})$' })
  @IsString()
  @Matches(/^\d{1,8}(\.\d{2})$/)
  discountedPrice!: string;

  @ApiProperty({ example: 4, minimum: 1, maximum: 1000 })
  @IsInt()
  @Min(1)
  @Max(1000)
  availableQuantity!: number;

  @ApiProperty({ example: '2026-07-10T21:00:00.000Z' })
  @IsISO8601()
  expirationTime!: string;
}
