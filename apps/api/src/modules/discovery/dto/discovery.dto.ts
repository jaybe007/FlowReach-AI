import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ExecuteSearchDto {
  @ApiPropertyOptional({
    description: 'Natural language search query e.g. "Find tech companies in London"',
  })
  @IsOptional()
  @IsString()
  naturalQuery?: string;

  @ApiPropertyOptional({
    description: 'Structured keyword for search, e.g. "Software"',
  })
  @IsOptional()
  @IsString()
  queryKeyword?: string;

  @ApiPropertyOptional({
    description: '2-letter ISO country code, e.g. "NG", "GB", "US"',
  })
  @IsOptional()
  @IsString()
  countryCode?: string;

  @ApiPropertyOptional({
    description: 'City, town, or region name, e.g. "Lagos", "London"',
  })
  @IsOptional()
  @IsString()
  cityOrRegion?: string;

  @ApiPropertyOptional({
    description: 'Master Industry Category Code, e.g. "INFORMATION_TECHNOLOGY"',
  })
  @IsOptional()
  @IsString()
  categoryCode?: string;

  @ApiPropertyOptional({
    description: 'Radius in meters for geographic search',
    default: 15000,
  })
  @IsOptional()
  @IsNumber()
  @Min(500)
  @Max(100000)
  radiusMeters?: number;

  @ApiPropertyOptional({ description: 'Geographic latitude' })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ description: 'Geographic longitude' })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({
    description: 'Data provider: "google_places", "openstreetmap", or "mock_provider"',
    default: 'google_places',
  })
  @IsOptional()
  @IsString()
  providerCode?: string;

  @ApiPropertyOptional({
    description: 'Maximum results to discover',
    default: 15,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50)
  maxResults?: number;

  @ApiPropertyOptional({
    description: 'Automatically perform website enrichment scan',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  enrichOnline?: boolean;
}

export class InterpretQueryDto {
  @ApiProperty({
    description: 'Natural language query to parse and interpret',
    example: 'Find real estate developers in Abuja, Nigeria with websites',
  })
  @IsString()
  query!: string;
}

export class SaveBusinessDto {
  @ApiPropertyOptional({ description: 'User ID of the assigned sales representative' })
  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @ApiPropertyOptional({ description: 'Custom tags for lead categorization', type: [String] })
  @IsOptional()
  @IsArray()
  tags?: string[];

  @ApiPropertyOptional({ description: 'Internal business notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ConvertToProspectDto {
  @ApiPropertyOptional({ description: 'User ID of assigned sales representative' })
  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @ApiPropertyOptional({
    description: 'Initial lead stage for Phase 3 CRM handover',
    enum: ['new', 'contacted', 'qualified'],
    default: 'new',
  })
  @IsOptional()
  @IsString()
  leadStage?: 'new' | 'contacted' | 'qualified';

  @ApiPropertyOptional({ description: 'Initial lead priority score (0-100)', default: 50 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  leadScore?: number;

  @ApiPropertyOptional({ description: 'Handover notes for sales and CRM' })
  @IsOptional()
  @IsString()
  customNotes?: string;
}
