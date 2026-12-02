import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsArray,
  IsObject,
  IsIn,
  Min,
  Max,
} from 'class-validator';
import {
  WORKER_STATUS,
  WORKER_ROLE,
  SAGA_COMPENSATION_STRATEGY,
  DEAD_LETTER_CLASSIFICATION,
} from '@flowreach/shared';

export class RegisterWorkerDto {
  @IsString()
  @IsNotEmpty()
  workerId!: string;

  @IsString()
  @IsNotEmpty()
  hostname!: string;

  @IsInt()
  pid!: number;

  @IsArray()
  @IsOptional()
  roles?: string[];

  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  maxConcurrency?: number;

  @IsInt()
  @Min(100)
  @IsOptional()
  pollIntervalMs?: number;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @IsString()
  @IsOptional()
  organisationId?: string;
}

export class WorkerHeartbeatDto {
  @IsInt()
  @Min(0)
  activeJobsCount!: number;

  @IsOptional()
  cpuUsagePct?: number;

  @IsOptional()
  memoryUsageMb?: number;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateWorkerStatusDto {
  @IsString()
  @IsIn([WORKER_STATUS.ACTIVE, WORKER_STATUS.DRAINING, WORKER_STATUS.STOPPED, WORKER_STATUS.DEAD])
  status!: string;

  @IsString()
  @IsOptional()
  reason?: string;
}

export class AcquireLeaseDto {
  @IsString()
  @IsNotEmpty()
  lockKey!: string;

  @IsString()
  @IsNotEmpty()
  workerId!: string;

  @IsString()
  @IsOptional()
  executionId?: string;

  @IsInt()
  @Min(5000)
  @Max(300000)
  @IsOptional()
  leaseDurationMs?: number;
}

export class RenewLeaseDto {
  @IsString()
  @IsNotEmpty()
  lockKey!: string;

  @IsString()
  @IsNotEmpty()
  workerId!: string;

  @IsString()
  @IsNotEmpty()
  token!: string;

  @IsInt()
  @Min(5000)
  @Max(300000)
  @IsOptional()
  leaseDurationMs?: number;
}

export class ReleaseLeaseDto {
  @IsString()
  @IsNotEmpty()
  lockKey!: string;

  @IsString()
  @IsNotEmpty()
  token!: string;
}

export class CreateOutboxEventDto {
  @IsString()
  @IsNotEmpty()
  topic!: string;

  @IsString()
  @IsNotEmpty()
  aggregateType!: string;

  @IsString()
  @IsNotEmpty()
  aggregateId!: string;

  @IsObject()
  payload!: Record<string, any>;

  @IsOptional()
  scheduledFor?: Date;
}

export class TriggerSagaRollbackDto {
  @IsString()
  @IsOptional()
  reason?: string;

  @IsString()
  @IsIn([
    SAGA_COMPENSATION_STRATEGY.BACKWARD_SEQUENTIAL,
    SAGA_COMPENSATION_STRATEGY.PARALLEL,
  ])
  @IsOptional()
  strategy?: string;
}

export class ReplayDeadLetterDto {
  @IsString()
  @IsOptional()
  targetQueue?: string;

  @IsObject()
  @IsOptional()
  overridePayload?: Record<string, any>;

  @IsString()
  @IsOptional()
  reason?: string;
}

export class DiscardDeadLetterDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;
}
