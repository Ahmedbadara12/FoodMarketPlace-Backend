import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateRbacRoleDto {
  @ApiPropertyOptional({ example: 'Support Manager' })
  @IsOptional()
  @IsString()
  @Length(2, 120)
  name?: string;

  @ApiPropertyOptional({ example: 'Can support merchants and inspect orders.' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  description?: string;
}
