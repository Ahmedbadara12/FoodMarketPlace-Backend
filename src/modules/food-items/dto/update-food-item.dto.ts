import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';

export class UpdateFoodItemDto {
  @ApiPropertyOptional({ example: '6f13c4e8-8d2b-4ac4-80cc-c6f73fddf4b8' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'Croissant box' })
  @IsOptional()
  @IsString()
  @Length(2, 160)
  name?: string;

  @ApiPropertyOptional({ example: 'Fresh croissants and danish pastries from today.' })
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  description?: string;

  @ApiPropertyOptional({ example: '/uploads/croissant-box.webp' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  imageUrl?: string;

  @ApiPropertyOptional({ example: '120.00', pattern: '^\\d{1,8}(\\.\\d{2})$' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,8}(\.\d{2})$/)
  basePrice?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
