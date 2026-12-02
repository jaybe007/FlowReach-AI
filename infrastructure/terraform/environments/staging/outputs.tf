# =================================================================================================
# FLOWREACH AI - STAGING AWS INFRASTRUCTURE OUTPUTS
# Aligned strictly with modules declared in infrastructure/terraform/environments/staging/main.tf
# =================================================================================================

output "vpc_id" {
  description = "Staging VPC ID"
  value       = module.vpc.vpc_id
}

output "rds_endpoint" {
  description = "RDS PostgreSQL 16 staging database endpoint"
  value       = module.rds.endpoint
}

output "rds_database_name" {
  description = "RDS PostgreSQL 16 staging database name"
  value       = module.rds.db_name
}

output "redis_primary_endpoint" {
  description = "ElastiCache Redis 7.2 primary endpoint"
  value       = module.elasticache.primary_endpoint_address
}

output "s3_bucket_name" {
  description = "Staging S3 storage bucket name"
  value       = module.s3.bucket_id
}

output "ecs_execution_role_arn" {
  description = "IAM execution role ARN for staging ECS tasks"
  value       = module.iam.execution_role_arn
}

output "ecs_task_role_arn" {
  description = "IAM task role ARN for staging ECS tasks"
  value       = module.iam.task_role_arn
}

output "alb_dns_name" {
  description = "Public URL / CNAME entry for FlowReach AI staging ALB"
  value       = module.alb.alb_dns_name
}

output "ecs_cluster_name" {
  description = "Staging ECS Cluster Name"
  value       = module.ecs.cluster_name
}

output "ecs_api_service_name" {
  description = "Staging ECS API Service Name"
  value       = module.ecs.api_service_name
}

output "ecs_worker_service_name" {
  description = "Staging ECS Worker Service Name"
  value       = module.ecs.worker_service_name
}

output "ecs_web_service_name" {
  description = "Staging ECS Web Service Name"
  value       = module.ecs.web_service_name
}

output "sns_alert_topic" {
  description = "Staging SNS Alert Topic ARN"
  value       = module.monitoring.sns_alert_topic_arn
}
