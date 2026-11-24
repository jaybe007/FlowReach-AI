output "alb_dns_name" {
  description = "Public URL / CNAME entry for FlowReach AI"
  value       = module.alb.alb_dns_name
}

output "ecs_cluster_name" {
  description = "ECS Cluster Name"
  value       = module.ecs.cluster_name
}

output "rds_endpoint" {
  description = "RDS PostgreSQL Database endpoint"
  value       = module.rds.endpoint
}

output "redis_primary_endpoint" {
  description = "ElastiCache Redis primary endpoint"
  value       = module.elasticache.primary_endpoint_address
}

output "s3_bucket_name" {
  description = "S3 Storage Bucket"
  value       = module.s3.bucket_id
}

output "sns_alert_topic" {
  description = "SNS Alert Topic ARN"
  value       = module.monitoring.sns_alert_topic_arn
}
