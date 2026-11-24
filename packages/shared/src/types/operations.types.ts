// =================================================================================================
// FLOWREACH AI - PHASE 13 SHARED TYPES: DEVOPS, INFRASTRUCTURE, OBSERVABILITY & OPERATIONS
// =================================================================================================

export const DeploymentEnvironmentType = {
  PRODUCTION: 'production',
  STAGING: 'staging',
  DEVELOPMENT: 'development',
  TESTING: 'testing',
} as const;
export type DeploymentEnvironmentType =
  (typeof DeploymentEnvironmentType)[keyof typeof DeploymentEnvironmentType];

export const ReleaseStatus = {
  DRAFT: 'draft',
  APPROVED: 'approved',
  DEPLOYED: 'deployed',
  ROLLED_BACK: 'rolled_back',
  REJECTED: 'rejected',
} as const;
export type ReleaseStatus = (typeof ReleaseStatus)[keyof typeof ReleaseStatus];

export const DeploymentStatus = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  HEALTH_CHECKING: 'health_checking',
  SUCCESS: 'success',
  FAILED: 'failed',
  ROLLED_BACK: 'rolled_back',
} as const;
export type DeploymentStatus = (typeof DeploymentStatus)[keyof typeof DeploymentStatus];

export const HealthStatus = {
  HEALTHY: 'healthy',
  DEGRADED: 'degraded',
  UNHEALTHY: 'unhealthy',
  CRITICAL: 'critical',
} as const;
export type HealthStatus = (typeof HealthStatus)[keyof typeof HealthStatus];

export const AlertSeverity = {
  INFORMATIONAL: 'informational',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
} as const;
export type AlertSeverity = (typeof AlertSeverity)[keyof typeof AlertSeverity];

export const AlertStatus = {
  TRIGGERED: 'triggered',
  ACKNOWLEDGED: 'acknowledged',
  RESOLVED: 'resolved',
  SUPPRESSED: 'suppressed',
} as const;
export type AlertStatus = (typeof AlertStatus)[keyof typeof AlertStatus];

export const IncidentSeverity = {
  SEV1_CRITICAL: 'sev1_critical',
  SEV2_MAJOR: 'sev2_major',
  SEV3_MODERATE: 'sev3_moderate',
  SEV4_MINOR: 'sev4_minor',
} as const;
export type IncidentSeverity = (typeof IncidentSeverity)[keyof typeof IncidentSeverity];

export const IncidentStatus = {
  DETECTED: 'detected',
  TRIAGED: 'triaged',
  INVESTIGATING: 'investigating',
  CONTAINED: 'contained',
  ERADICATED: 'eradicated',
  RECOVERED: 'recovered',
  CLOSED: 'closed',
} as const;
export type IncidentStatus = (typeof IncidentStatus)[keyof typeof IncidentStatus];

export const BackupStatus = {
  SUCCESS: 'success',
  FAILED: 'failed',
  IN_PROGRESS: 'in_progress',
  VERIFIED: 'verified',
} as const;
export type BackupStatus = (typeof BackupStatus)[keyof typeof BackupStatus];

export interface IDeploymentEnvironment {
  id: string;
  name: string;
  slug: string;
  provider: string;
  region: string;
  clusterName?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IDeploymentRelease {
  id: string;
  version: string;
  commitSha: string;
  releaseNotes?: string | null;
  status: ReleaseStatus;
  approvedBy?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IDeploymentRecord {
  id: string;
  environmentId: string;
  releaseId: string;
  deployedBy?: string | null;
  status: DeploymentStatus;
  rollbackFromId?: string | null;
  logs?: string | null;
  startedAt: string;
  completedAt?: string | null;
  environment?: IDeploymentEnvironment;
  release?: IDeploymentRelease;
}

export interface ISystemHealthSummary {
  overallStatus: HealthStatus;
  uptimeSeconds: number;
  timestamp: string;
  components: {
    api: { status: HealthStatus; latencyMs: number };
    database: { status: HealthStatus; latencyMs: number; poolActive: number };
    redis: { status: HealthStatus; latencyMs: number; memoryUsedMb: number };
    workers: { status: HealthStatus; activeQueues: number; waitingJobs: number; failedJobs: number };
    storage: { status: HealthStatus; reachable: boolean };
  };
  metrics: {
    cpuPercent: number;
    memoryUsedMb: number;
    memoryTotalMb: number;
  };
}

export interface IOperationalAlert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  source: string;
  status: AlertStatus;
  acknowledgedBy?: string | null;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface IIncidentRecord {
  id: string;
  incidentNumber: string;
  title: string;
  summary: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  commander?: string | null;
  affectedServices: string[];
  rootCause?: string | null;
  resolution?: string | null;
  startedAt: string;
  resolvedAt?: string | null;
  postmortemUrl?: string | null;
  createdAt: string;
}

export interface IBackupRecord {
  id: string;
  backupType: 'database' | 'redis' | 's3' | 'full';
  targetService: string;
  storageLocation: string;
  sizeBytes: number;
  status: BackupStatus;
  rpoMinutes: number;
  rtoMinutes: number;
  isRestoreTested: boolean;
  restoreTestedAt?: string | null;
  createdAt: string;
}

export interface IInfrastructureResourceCost {
  id: string;
  name: string;
  serviceType: string;
  tier: string;
  region: string;
  estimatedMonthlyCostUsd: number;
  utilizationPercent: number;
  status: 'active' | 'idle' | 'stopped';
}
