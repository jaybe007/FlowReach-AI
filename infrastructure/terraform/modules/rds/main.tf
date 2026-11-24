# =================================================================================================
# FLOWREACH AI - TERRAFORM RDS POSTGRESQL MODULE
# Multi-AZ PostgreSQL 16 with Storage Auto-scaling, Automated Backups, PITR & KMS Encryption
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
  description = "Subnet IDs for DB Subnet Group"
}

variable "security_group_id" {
  type        = string
  description = "RDS Security Group ID"
}

variable "db_instance_class" {
  type        = string
  default     = "db.t4g.medium"
  description = "RDS instance class"
}

variable "allocated_storage" {
  type        = number
  default     = 50
  description = "Initial allocated storage in GB"
}

variable "max_allocated_storage" {
  type        = number
  default     = 500
  description = "Maximum storage limit for auto-scaling in GB"
}

variable "multi_az" {
  type        = bool
  default     = true
  description = "Enable Multi-AZ failover"
}

variable "backup_retention_period" {
  type        = number
  default     = 30
  description = "Days of automated backup snapshots to retain"
}

variable "database_name" {
  type        = string
  default     = "flowreach_db"
}

variable "master_username" {
  type        = string
  default     = "flowreach_admin"
}

variable "master_password" {
  type        = string
  sensitive   = true
  description = "Master password for PostgreSQL database"
}

# 1. DB Subnet Group
resource "aws_db_subnet_group" "main" {
  name       = "flowreach-${var.environment}-db-subnet-group"
  subnet_ids = var.subnet_ids

  tags = {
    Name        = "flowreach-${var.environment}-db-subnet-group"
    Environment = var.environment
  }
}

# 2. DB Parameter Group (Postgres 16 settings: SSL enforced, UTC timezone)
resource "aws_db_parameter_group" "pg16" {
  name   = "flowreach-${var.environment}-pg16-params"
  family = "postgres16"

  parameter {
    name  = "rds.force_ssl"
    value = "1"
  }

  parameter {
    name  = "timezone"
    value = "UTC"
  }

  tags = {
    Name        = "flowreach-${var.environment}-pg16-params"
    Environment = var.environment
  }
}

# 3. RDS PostgreSQL Instance
resource "aws_db_instance" "main" {
  identifier                  = "flowreach-${var.environment}-postgres"
  engine                      = "postgres"
  engine_version              = "16.3"
  instance_class              = var.db_instance_class
  allocated_storage           = var.allocated_storage
  max_allocated_storage       = var.max_allocated_storage
  storage_type                = "gp3"
  storage_encrypted           = true
  multi_az                    = var.multi_az
  publicly_accessible         = false

  db_name                     = var.database_name
  username                    = var.master_username
  password                    = var.master_password
  port                        = 5432

  db_subnet_group_name        = aws_db_subnet_group.main.name
  vpc_security_group_ids      = [var.security_group_id]
  parameter_group_name        = aws_db_parameter_group.pg16.name

  backup_retention_period     = var.backup_retention_period
  backup_window               = "02:00-03:00" # UTC
  maintenance_window          = "Sun:03:30-Sun:04:30" # UTC
  auto_minor_version_upgrade  = true
  deletion_protection         = var.environment == "production" ? true : false
  skip_final_snapshot         = var.environment == "production" ? false : true
  final_snapshot_identifier   = "flowreach-${var.environment}-postgres-final-snapshot"

  tags = {
    Name        = "flowreach-${var.environment}-postgres"
    Environment = var.environment
    ManagedBy   = "Terraform"
    Owner       = "Cloud Current International Limited"
  }
}

# Outputs
output "endpoint" {
  value = aws_db_instance.main.endpoint
}

output "address" {
  value = aws_db_instance.main.address
}

output "port" {
  value = aws_db_instance.main.port
}

output "db_name" {
  value = aws_db_instance.main.db_name
}
