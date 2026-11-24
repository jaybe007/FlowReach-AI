// =================================================================================================
// FLOWREACH AI - PHASE 13 CONSTANTS: DEVOPS, INFRASTRUCTURE & PRODUCTION OPERATIONS
// =================================================================================================

import {
  DeploymentEnvironmentType,
  ReleaseStatus,
  DeploymentStatus,
  HealthStatus,
  AlertSeverity,
  AlertStatus,
  IncidentSeverity,
  IncidentStatus,
  BackupStatus,
} from '../types/operations.types';

export const DEFAULT_ENVIRONMENTS = [
  {
    name: 'Production AWS',
    slug: DeploymentEnvironmentType.PRODUCTION,
    provider: 'aws',
    region: 'us-east-1',
    clusterName: 'flowreach-production-cluster',
    isActive: true,
  },
  {
    name: 'Staging AWS',
    slug: DeploymentEnvironmentType.STAGING,
    provider: 'aws',
    region: 'us-east-1',
    clusterName: 'flowreach-staging-cluster',
    isActive: true,
  },
  {
    name: 'Development',
    slug: DeploymentEnvironmentType.DEVELOPMENT,
    provider: 'docker',
    region: 'local',
    clusterName: 'flowreach-local-compose',
    isActive: true,
  },
];

export const DEFAULT_ALERT_RULES = [
  {
    metricName: 'api_error_rate_5xx',
    threshold: 2.0, // percent
    condition: 'greater_than',
    durationSeconds: 300,
    severity: AlertSeverity.CRITICAL,
    description: 'API 5xx error rate exceeds 2% over 5 minutes',
  },
  {
    metricName: 'api_p95_latency_ms',
    threshold: 800, // ms
    condition: 'greater_than',
    durationSeconds: 300,
    severity: AlertSeverity.HIGH,
    description: 'API P95 response time exceeds 800ms',
  },
  {
    metricName: 'worker_queue_backlog',
    threshold: 500, // jobs
    condition: 'greater_than',
    durationSeconds: 600,
    severity: AlertSeverity.MEDIUM,
    description: 'BullMQ queue backlog exceeds 500 unhandled jobs',
  },
  {
    metricName: 'rds_free_storage_gb',
    threshold: 10, // GB
    condition: 'less_than',
    durationSeconds: 300,
    severity: AlertSeverity.HIGH,
    description: 'PostgreSQL free storage space under 10 GB',
  },
  {
    metricName: 'redis_memory_utilization',
    threshold: 85, // percent
    condition: 'greater_than',
    durationSeconds: 300,
    severity: AlertSeverity.HIGH,
    description: 'Redis cache memory exceeds 85% capacity',
  },
];

export const DEFAULT_INFRASTRUCTURE_RESOURCES = [
  {
    id: 'res-vpc',
    name: 'Amazon VPC Multi-AZ',
    serviceType: 'Networking',
    tier: 'Dual NAT Gateway (us-east-1)',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 65.0,
    utilizationPercent: 42,
    status: 'active' as const,
  },
  {
    id: 'res-alb',
    name: 'Application Load Balancer',
    serviceType: 'Compute / Networking',
    tier: 'Internet-facing ALB (TLS 1.3)',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 25.0,
    utilizationPercent: 35,
    status: 'active' as const,
  },
  {
    id: 'res-ecs-api',
    name: 'ECS Fargate API Service',
    serviceType: 'Compute',
    tier: '3 Tasks x 1 vCPU, 2GB RAM',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 110.0,
    utilizationPercent: 58,
    status: 'active' as const,
  },
  {
    id: 'res-ecs-worker',
    name: 'ECS Fargate Worker Service',
    serviceType: 'Compute',
    tier: '3 Tasks x 1 vCPU, 2GB RAM',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 110.0,
    utilizationPercent: 62,
    status: 'active' as const,
  },
  {
    id: 'res-ecs-web',
    name: 'ECS Fargate Web Nginx',
    serviceType: 'Compute',
    tier: '2 Tasks x 0.5 vCPU, 1GB RAM',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 36.0,
    utilizationPercent: 28,
    status: 'active' as const,
  },
  {
    id: 'res-rds',
    name: 'Amazon RDS PostgreSQL 16',
    serviceType: 'Database',
    tier: 'db.t4g.large Multi-AZ (100GB gp3)',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 185.0,
    utilizationPercent: 48,
    status: 'active' as const,
  },
  {
    id: 'res-redis',
    name: 'Amazon ElastiCache Redis 7.2',
    serviceType: 'Cache & Queue',
    tier: 'cache.t4g.medium (2 nodes Multi-AZ)',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 98.0,
    utilizationPercent: 44,
    status: 'active' as const,
  },
  {
    id: 'res-s3',
    name: 'Amazon S3 Storage & Backups',
    serviceType: 'Storage',
    tier: 'S3 Standard + Versioning (250GB)',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 12.0,
    utilizationPercent: 25,
    status: 'active' as const,
  },
  {
    id: 'res-cloudwatch',
    name: 'Amazon CloudWatch & WAF',
    serviceType: 'Observability & Security',
    tier: 'Logs (30d retention), Metrics, Alarms, WAF',
    region: 'us-east-1',
    estimatedMonthlyCostUsd: 45.0,
    utilizationPercent: 50,
    status: 'active' as const,
  },
];
