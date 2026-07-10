import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateRbacPermissionDto {
  @ApiPropertyOptional({ example: 'Read Reports' })
  @IsOptional()
  @IsString()
  @Length(2, 160)
  name?: string;

  @ApiPropertyOptional({ example: 'Allows viewing reporting dashboards.' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  description?: string;
}
