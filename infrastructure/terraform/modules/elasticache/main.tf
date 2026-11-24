# =================================================================================================
# FLOWREACH AI - TERRAFORM ELASTICACHE REDIS MODULE
# Multi-AZ Redis 7.2 Replication Group with In-Transit & At-Rest Encryption, Auth Token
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

variable "subnet_ids" {
  type        = list(string)
  description = "Subnet IDs for ElastiCache Subnet Group"
}

variable "security_group_id" {
  type        = string
  description = "ElastiCache Security Group ID"
}

variable "node_type" {
  type        = string
  default     = "cache.t4g.small"
  description = "ElastiCache node type"
}

variable "num_cache_clusters" {
  type        = number
  default     = 2
  description = "Number of cache clusters (primary + replicas)"
}

variable "auth_token" {
  type        = string
  sensitive   = true
  description = "Redis AUTH token (min 16 chars)"
}

# 1. ElastiCache Subnet Group
resource "aws_elasticache_subnet_group" "main" {
  name       = "flowreach-${var.environment}-redis-subnet-group"
  subnet_ids = var.subnet_ids

  tags = {
    Name        = "flowreach-${var.environment}-redis-subnet-group"
    Environment = var.environment
  }
}

# 2. Parameter Group (Redis 7.x)
resource "aws_elasticache_parameter_group" "redis7" {
  name   = "flowreach-${var.environment}-redis7-params"
  family = "redis7"

  parameter {
    name  = "maxmemory-policy"
    value = "noeviction" # Protect BullMQ queue items from eviction!
  }

  tags = {
    Name        = "flowreach-${var.environment}-redis7-params"
    Environment = var.environment
  }
}

# 3. Redis Replication Group
resource "aws_elasticache_replication_group" "main" {
  replication_group_id          = "flowreach-${var.environment}-redis"
  description                   = "FlowReach AI Redis Cache & BullMQ Cluster"
  node_type                     = var.node_type
  num_cache_clusters            = var.num_cache_clusters
  port                          = 6379
  parameter_group_name          = aws_elasticache_parameter_group.redis7.name
  subnet_group_name             = aws_elasticache_subnet_group.main.name
  security_group_ids            = [var.security_group_id]

  automatic_failover_enabled    = var.num_cache_clusters > 1 ? true : false
  multi_az_enabled              = var.num_cache_clusters > 1 ? true : false

  at_rest_encryption_enabled    = true
  transit_encryption_enabled    = true
  auth_token                    = var.auth_token

  snapshot_retention_limit      = var.environment == "production" ? 7 : 1
  snapshot_window               = "04:00-05:00" # UTC
  maintenance_window            = "sun:05:30-sun:06:30" # UTC

  tags = {
    Name        = "flowreach-${var.environment}-redis"
    Environment = var.environment
    ManagedBy   = "Terraform"
    Owner       = "Cloud Current International Limited"
  }
}

# Outputs
output "primary_endpoint_address" {
  value = aws_elasticache_replication_group.main.primary_endpoint_address
}

output "reader_endpoint_address" {
  value = aws_elasticache_replication_group.main.reader_endpoint_address
}

output "port" {
  value = aws_elasticache_replication_group.main.port
}
