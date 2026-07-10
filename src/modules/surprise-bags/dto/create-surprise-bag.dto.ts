import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';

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

  @ApiProperty({ example: '6f13c4e8-8d2b-4ac4-80cc-c6f73fddf4b8' })
  @IsUUID()
  categoryId!: string;

  @ApiPropertyOptional({ example: '9fe8e803-e116-48b2-a66f-6e1f199fa111' })
  @IsOptional()
  @IsUUID()
  itemId?: string;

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
