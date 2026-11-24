# =================================================================================================
# FLOWREACH AI - TERRAFORM MONITORING & ALERTS MODULE
# CloudWatch Metric Alarms, Multi-Channel SNS Alert Topic & Operational Metrics
# =================================================================================================

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "environment" {
  type        = string
  description = "Environment name (production, staging, development)"
}

variable "cluster_name" {
  type        = string
  description = "ECS Cluster Name"
}

variable "api_service_name" {
  type        = string
  description = "API ECS Service Name"
}

variable "worker_service_name" {
  type        = string
  description = "Worker ECS Service Name"
}

variable "rds_identifier" {
  type        = string
  description = "RDS DB Instance Identifier"
}

variable "alert_email" {
  type        = string
  default     = "devops-alerts@cloudcurrent.com"
  description = "Default recipient for operational alerts"
}

# 1. SNS Topic for Operational Alerts
resource "aws_sns_topic" "alerts" {
  name = "flowreach-${var.environment}-operational-alerts"

  tags = {
    Name        = "flowreach-${var.environment}-operational-alerts"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# 2. Alarm: API ECS Service High CPU Utilization (> 80% for 5 min)
resource "aws_cloudwatch_metric_alarm" "api_cpu_high" {
  alarm_name          = "flowreach-${var.environment}-api-cpu-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = 300
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "API ECS service CPU utilization exceeds 80%"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = var.api_service_name
  }
}

# 3. Alarm: API ECS Service High Memory Utilization (> 85% for 5 min)
resource "aws_cloudwatch_metric_alarm" "api_memory_high" {
  alarm_name          = "flowreach-${var.environment}-api-memory-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "MemoryUtilization"
  namespace           = "AWS/ECS"
  period              = 300
  statistic           = "Average"
  threshold           = 85
  alarm_description   = "API ECS service Memory utilization exceeds 85%"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = var.api_service_name
  }
}

# 4. Alarm: Worker ECS Service High Memory Utilization (> 85% for 5 min)
resource "aws_cloudwatch_metric_alarm" "worker_memory_high" {
  alarm_name          = "flowreach-${var.environment}-worker-memory-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "MemoryUtilization"
  namespace           = "AWS/ECS"
  period              = 300
  statistic           = "Average"
  threshold           = 85
  alarm_description   = "Worker ECS service Memory utilization exceeds 85%"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = var.worker_service_name
  }
}

# 5. Alarm: RDS PostgreSQL Low Free Storage Space (< 10 GB)
resource "aws_cloudwatch_metric_alarm" "rds_low_storage" {
  alarm_name          = "flowreach-${var.environment}-rds-low-storage"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = 1
  metric_name         = "FreeStorageSpace"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Average"
  threshold           = 10737418240 # 10 GB in bytes
  alarm_description   = "PostgreSQL database free storage is under 10 GB"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = {
    DBInstanceIdentifier = var.rds_identifier
  }
}

# Outputs
output "sns_alert_topic_arn" {
  value = aws_sns_topic.alerts.arn
}
