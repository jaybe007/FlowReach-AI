import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsArray,
  IsNumber,
  IsBoolean,
} from 'class-validator';
import {
  IncidentSeverity,
  IncidentStatus,
  AlertSeverity,
} from '@flowreach/shared';

export class CreateReleaseDto {
  @IsString()
  @IsNotEmpty()
  version!: string;

  @IsString()
  @IsNotEmpty()
  commitSha!: string;

  @IsString()
  @IsOptional()
  releaseNotes?: string;
}

export class TriggerDeploymentDto {
  @IsString()
  @IsNotEmpty()
  environmentSlug!: string; // 'production', 'staging', 'development'

  @IsString()
  @IsNotEmpty()
  releaseVersion!: string;
}

export class RollbackDeploymentDto {
  @IsString()
  @IsNotEmpty()
  environmentSlug!: string;

  @IsString()
  @IsNotEmpty()
  targetReleaseVersion!: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class CreateIncidentDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  summary!: string;

  @IsString()
  @IsNotEmpty()
  severity!: IncidentSeverity;

  @IsArray()
  @IsString({ each: true })
  affectedServices!: string[];

  @IsString()
  @IsOptional()
  commander?: string;
}

export class UpdateIncidentDto {
  @IsString()
  @IsOptional()
  status?: IncidentStatus;

  @IsString()
  @IsOptional()
  rootCause?: string;

  @IsString()
  @IsOptional()
  resolution?: string;

  @IsString()
  @IsOptional()
  postmortemUrl?: string;
}

export class RecordRestoreTestDto {
  @IsBoolean()
  isSuccess!: boolean;

  @IsString()
  @IsOptional()
  notes?: string;
}
