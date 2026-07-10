import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Bakery & Pastries' })
  @IsString()
  @Length(2, 120)
  name!: string;
}
