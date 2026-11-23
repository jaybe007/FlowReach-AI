import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsIn,
  Min,
  Max,
} from 'class-validator';

// ============================================================================
// DATE RANGE & GENERAL QUERY DTOs
// ============================================================================

export class DateRangeQueryDto {
  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  @IsIn(['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'custom'])
  periodType?: string = 'monthly';

  @IsOptional()
  @IsBoolean()
  compareWithPrevious?: boolean = true;
}

export class AttributionQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsString()
  @IsIn(['first_touch', 'last_touch', 'linear', 'time_decay', 'u_shaped'])
  model?: string = 'linear';
}

export class ForecastingQueryDto {
  @IsOptional()
  @IsString()
  @IsIn(['TOTAL_REVENUE', 'ARR', 'MRR', 'PIPELINE_VALUE', 'WIN_RATE', 'NEW_LEADS', 'DEALS_WON'])
  metricKey?: string = 'TOTAL_REVENUE';

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(12)
  periodsAhead?: number = 3;
}

// ============================================================================
// KPI REGISTRY DTOs
// ============================================================================

export class CreateMetricDefinitionDto {
  @IsString()
  metricKey!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsIn(['executive', 'sales', 'marketing', 'cs', 'finance', 'ai', 'productivity', 'custom'])
  category!: string;

  @IsString()
  @IsIn(['standard', 'ratio', 'percentage', 'sum', 'average', 'count'])
  formulaType!: string;

  @IsOptional()
  @IsString()
  numerator?: string;

  @IsOptional()
  @IsString()
  denominator?: string;

  @IsString()
  @IsIn(['currency', 'count', 'percentage', 'days', 'score', 'ratio', 'tokens', 'usd'])
  unit!: string;

  @IsOptional()
  @IsString()
  ownerRole?: string;

  @IsOptional()
  @IsNumber()
  targetValue?: number;

  @IsOptional()
  @IsNumber()
  warningThreshold?: number;

  @IsOptional()
  @IsNumber()
  criticalThreshold?: number;

  @IsOptional()
  @IsNumber()
  freshnessIntervalMinutes?: number = 60;
}

export class UpdateMetricDefinitionDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  targetValue?: number;

  @IsOptional()
  @IsNumber()
  warningThreshold?: number;

  @IsOptional()
  @IsNumber()
  criticalThreshold?: number;

  @IsOptional()
  @IsNumber()
  freshnessIntervalMinutes?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ============================================================================
// REPORT BUILDER & SCHEDULE DTOs
// ============================================================================

export class CreateReportDefinitionDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsIn(['executive', 'sales', 'marketing', 'cs', 'finance', 'ai', 'custom'])
  category!: string;

  @IsArray()
  dimensions!: string[];

  @IsArray()
  metrics!: string[];

  @IsOptional()
  filters?: Record<string, any>;

  @IsString()
  @IsIn(['bar', 'line', 'pie', 'table', 'funnel', 'metric_card'])
  chartType!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean = false;
}

export class CreateReportScheduleDto {
  @IsString()
  reportDefinitionId!: string;

  @IsString()
  @IsIn(['daily', 'weekly', 'monthly'])
  frequency!: string;

  @IsArray()
  recipients!: string[];

  @IsString()
  @IsIn(['csv', 'json', 'pdf_summary'])
  format!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

// ============================================================================
// AI BI ANALYST DTO
// ============================================================================

export class AiBiQueryDto {
  @IsString()
  question!: string;

  @IsOptional()
  filters?: {
    startDate?: string;
    endDate?: string;
    category?: string;
  };
}

// ============================================================================
// EVENT LOGGING DTO
// ============================================================================

export class LogAnalyticsEventDto {
  @IsString()
  eventType!: string;

  @IsString()
  eventCategory!: string;

  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsString()
  entityId?: string;

  @IsOptional()
  properties?: Record<string, any>;
}
