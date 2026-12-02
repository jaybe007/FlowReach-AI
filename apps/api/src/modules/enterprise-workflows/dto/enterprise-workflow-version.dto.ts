// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW VERSIONING DTOs
// ==============================================================================

import { IsString, IsOptional, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDraftVersionDto {
  @ApiPropertyOptional({ description: 'Summary description for the new draft version' })
  @IsString()
  @IsOptional()
  changeSummary?: string;
}

export class PublishVersionDto {
  @ApiPropertyOptional({ description: 'Final release notes / changelog for published version' })
  @IsString()
  @IsOptional()
  changeSummary?: string;
}

export class CompareVersionsQueryDto {
  @ApiProperty({ description: 'First version number to compare', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  v1!: number;

  @ApiProperty({ description: 'Second version number to compare', example: 2 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  v2!: number;
}
