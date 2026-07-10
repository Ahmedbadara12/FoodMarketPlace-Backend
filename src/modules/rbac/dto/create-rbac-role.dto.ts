import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateRbacRoleDto {
  @ApiProperty({ example: 'support_manager' })
  @IsString()
  @Length(2, 80)
  @Matches(/^[a-z0-9:_-]+$/)
  key!: string;

  @ApiProperty({ example: 'Support Manager' })
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiPropertyOptional({ example: 'Can support merchants and inspect orders.' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  description?: string;
}
