import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateRbacPermissionDto {
  @ApiProperty({ example: 'reports:read' })
  @IsString()
  @Length(2, 120)
  @Matches(/^[a-z0-9:_-]+$/)
  key!: string;

  @ApiProperty({ example: 'Read Reports' })
  @IsString()
  @Length(2, 160)
  name!: string;

  @ApiPropertyOptional({ example: 'Allows viewing reporting dashboards.' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  description?: string;
}
