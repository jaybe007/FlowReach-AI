import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsEnum,
  IsUrl,
  IsNumber,
  Min,
  Max,
  IsBoolean,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsArray()
  @IsString({ each: true })
  scopes!: string[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  rateLimitPerMinute?: number;

  @IsOptional()
  @IsString()
  expiresAt?: string;
}

export class RegisterOAuthClientDto {
  @IsString()
  @IsNotEmpty()
  clientName!: string;

  @IsArray()
  @IsUrl({}, { each: true })
  redirectUris!: string[];

  @IsArray()
  @IsString({ each: true })
  allowedScopes!: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  grantTypes?: string[];

  @IsOptional()
  @IsString()
  clientType?: string; // 'confidential' | 'public'
}

export class OAuthAuthorizeDto {
  @IsString()
  @IsNotEmpty()
  clientId!: string;

  @IsString()
  @IsNotEmpty()
  redirectUri!: string;

  @IsString()
  @IsNotEmpty()
  responseType!: string; // 'code'

  @IsString()
  @IsNotEmpty()
  scope!: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  codeChallenge?: string;

  @IsOptional()
  @IsString()
  codeChallengeMethod?: string; // 'S256'
}

export class OAuthTokenDto {
  @IsString()
  @IsNotEmpty()
  grantType!: string; // 'authorization_code' | 'client_credentials' | 'refresh_token'

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  redirectUri?: string;

  @IsOptional()
  @IsString()
  clientId?: string;

  @IsOptional()
  @IsString()
  clientSecret?: string;

  @IsOptional()
  @IsString()
  codeVerifier?: string;

  @IsOptional()
  @IsString()
  refreshToken?: string;

  @IsOptional()
  @IsString()
  scope?: string;
}

export class OAuthRevokeDto {
  @IsString()
  @IsNotEmpty()
  token!: string;

  @IsOptional()
  @IsString()
  tokenTypeHint?: string; // 'access_token' | 'refresh_token'
}

export class CreateWebhookEndpointDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsUrl()
  @IsNotEmpty()
  targetUrl!: string;

  @IsArray()
  @IsString({ each: true })
  eventTopics!: string[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  rateLimitPerSecond?: number;

  @IsOptional()
  @IsObject()
  filterMetadata?: Record<string, any>;
}

export class UpdateWebhookEndpointDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsUrl()
  targetUrl?: string;

  @IsOptional()
  @IsString()
  status?: string; // 'active' | 'disabled'

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eventTopics?: string[];
}

export class InstallIntegrationDto {
  @IsString()
  @IsNotEmpty()
  appId!: string;

  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  grantedScopes?: string[];
}

export class ConfigureIntegrationConnectionDto {
  @IsString()
  @IsNotEmpty()
  authType!: string; // 'oauth2' | 'api_key' | 'token'

  @IsObject()
  @IsNotEmpty()
  credentials!: Record<string, any>;

  @IsOptional()
  @IsString()
  externalAccountId?: string;

  @IsOptional()
  @IsString()
  externalAccountName?: string;
}

export class CreateFieldMappingDto {
  @IsString()
  @IsNotEmpty()
  sourceEntity!: string;

  @IsString()
  @IsNotEmpty()
  targetEntity!: string;

  @IsOptional()
  @IsString()
  direction?: string; // 'inbound' | 'outbound' | 'bidirectional'

  @IsOptional()
  @IsString()
  conflictPolicy?: string; // 'external_wins' | 'flowreach_wins' | 'most_recent_wins' | 'manual'

  @IsArray()
  mappingRules!: Array<{
    flowreachField: string;
    externalField: string;
    transformType?: string;
    isRequired?: boolean;
  }>;
}

export class TriggerSyncDto {
  @IsString()
  @IsNotEmpty()
  entityType!: string; // 'lead' | 'contact' | 'deal' | 'company'

  @IsString()
  @IsNotEmpty()
  direction!: string; // 'inbound' | 'outbound'

  @IsOptional()
  @IsString()
  syncType?: string; // 'initial_full' | 'incremental' | 'manual'
}

export class OpenApiQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class CreateOpenApiLeadDto {
  @IsString()
  @IsNotEmpty()
  businessName!: string;

  @IsOptional()
  @IsString()
  businessEmail?: string;

  @IsOptional()
  @IsString()
  businessPhone?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  decisionMakerName?: string;

  @IsOptional()
  @IsString()
  decisionMakerEmail?: string;

  @IsOptional()
  @IsString()
  decisionMakerPhone?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsObject()
  customFields?: Record<string, any>;
}

export class UpdateOpenApiLeadDto {
  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  businessEmail?: string;

  @IsOptional()
  @IsString()
  businessPhone?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  decisionMakerName?: string;

  @IsOptional()
  @IsString()
  decisionMakerEmail?: string;

  @IsOptional()
  @IsObject()
  customFields?: Record<string, any>;
}

export class CreateOpenApiOpportunityDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  pipelineStage?: string;

  @IsNumber()
  value!: number;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @IsOptional()
  @IsNumber()
  probabilityPercent?: number = 50;

  @IsOptional()
  @IsString()
  expectedCloseDate?: string;
}

export class CreateOpenApiTicketDto {
  @IsString()
  @IsNotEmpty()
  subject!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsNotEmpty()
  customerId!: string;

  @IsOptional()
  @IsString()
  priority?: string = 'medium'; // 'low' | 'medium' | 'high' | 'urgent'

  @IsOptional()
  @IsString()
  category?: string = 'technical_support';
}
