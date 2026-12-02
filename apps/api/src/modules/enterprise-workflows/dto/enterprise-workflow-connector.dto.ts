// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW CONNECTOR DTOS
// ==============================================================================

import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateConnectorDto {
  @ApiProperty({ description: 'Connector type identifier (e.g. salesforce, hubspot, stripe, rest_api)' })
  @IsString()
  @IsNotEmpty()
  connectorType!: string;

  @ApiProperty({ description: 'Human-friendly display name' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ description: 'Base endpoint URL' })
  @IsOptional()
  @IsString()
  baseUrl?: string;

  @ApiProperty({ description: 'Authentication type (none, api_key, bearer_token, oauth2, basic)' })
  @IsString()
  @IsNotEmpty()
  authType!: string;

  @ApiProperty({ description: 'Plaintext credentials dictionary to be encrypted via AES-256-GCM' })
  @IsObject()
  @IsNotEmpty()
  credentials!: Record<string, any>;

  @ApiPropertyOptional({ description: 'Associated Model 201 EnterpriseIntegrationAccount ID' })
  @IsOptional()
  @IsString()
  integrationAccountId?: string;
}

export class UpdateConnectorDto {
  @ApiPropertyOptional({ description: 'Human-friendly display name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Base endpoint URL' })
  @IsOptional()
  @IsString()
  baseUrl?: string;

  @ApiPropertyOptional({ description: 'Authentication type' })
  @IsOptional()
  @IsString()
  authType?: string;

  @ApiPropertyOptional({ description: 'Active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class RotateConnectorCredentialDto {
  @ApiProperty({ description: 'New credentials dictionary to overwrite and re-encrypt' })
  @IsObject()
  @IsNotEmpty()
  newCredentials!: Record<string, any>;
}
