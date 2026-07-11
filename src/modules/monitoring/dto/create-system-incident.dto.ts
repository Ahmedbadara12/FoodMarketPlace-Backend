import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { IncidentSeverity, IncidentStatus } from '../entities/system-incident.entity';

export class CreateSystemIncidentDto {
  @ApiProperty() @IsString() @MaxLength(180) title!: string;
  @ApiProperty() @IsString() summary!: string;
  @ApiProperty({ enum: IncidentSeverity }) @IsEnum(IncidentSeverity) severity!: IncidentSeverity;
  @ApiPropertyOptional({ enum: IncidentStatus }) @IsOptional() @IsEnum(IncidentStatus) status?: IncidentStatus;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() impactedModules?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() resolutionNote?: string;
}
