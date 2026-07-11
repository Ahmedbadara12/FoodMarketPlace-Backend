import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateAlertRuleDto {
  @ApiProperty() @IsString() @MaxLength(120) key!: string;
  @ApiProperty() @IsString() @MaxLength(180) name!: string;
  @ApiProperty() @IsString() @MaxLength(120) metric!: string;
  @ApiProperty() @IsString() @MaxLength(16) operator!: string;
  @ApiProperty() @IsString() threshold!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) escalationTarget?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
