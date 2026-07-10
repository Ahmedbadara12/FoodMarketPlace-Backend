import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class UpdateCategoryDto {
  @ApiProperty({ example: 'Desserts & Drinks' })
  @IsString()
  @Length(2, 120)
  name!: string;
}
