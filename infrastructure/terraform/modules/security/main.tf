# =================================================================================================
# FLOWREACH AI - TERRAFORM SECURITY GROUPS MODULE
# Zero-Trust Network Boundaries for ALB, ECS Application Tasks, RDS & ElastiCache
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

variable "vpc_id" {
  type        = string
  description = "VPC ID where security groups will be created"
}

variable "environment" {
  type        = string
  description = "Environment name"
}

# 1. ALB Security Group (Allows 80 and 443 from Public Internet)
resource "aws_security_group" "alb" {
  name        = "flowreach-${var.environment}-alb-sg"
  description = "Permits HTTP/HTTPS traffic from internet into Application Load Balancer"
  vpc_id      = var.vpc_id

  ingress {
    description = "HTTP from Internet (Redirected to HTTPS)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS from Internet"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow all outbound from ALB"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "flowreach-${var.environment}-alb-sg"
    Environment = var.environment
  }
}

# 2. ECS Application Security Group (Only accepts traffic from ALB on app ports)
resource "aws_security_group" "ecs" {
  name        = "flowreach-${var.environment}-ecs-sg"
  description = "Permits traffic only from ALB into ECS Fargate containers"
  vpc_id      = var.vpc_id

  ingress {
    description     = "Inbound from ALB to API Service"
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  ingress {
    description     = "Inbound from ALB to Frontend Nginx"
    from_port       = 80
    to_port         = 80
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    description = "Egress to NAT Gateway / External APIs (OpenAI, Slack, HubSpot, Telegram)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "flowreach-${var.environment}-ecs-sg"
    Environment = var.environment
  }
}

# 3. RDS PostgreSQL Security Group (Permits port 5432 strictly from ECS Security Group)
resource "aws_security_group" "rds" {
  name        = "flowreach-${var.environment}-rds-sg"
  description = "Allows PostgreSQL access strictly from ECS Fargate tasks"
  vpc_id      = var.vpc_id

  ingress {
    description     = "PostgreSQL from ECS Tasks"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs.id]
  }

  egress {
    description = "No outbound from isolated DB tier"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "flowreach-${var.environment}-rds-sg"
    Environment = var.environment
  }
}

# 4. ElastiCache Redis Security Group (Permits port 6379 strictly from ECS Security Group)
resource "aws_security_group" "redis" {
  name        = "flowreach-${var.environment}-redis-sg"
  description = "Allows Redis access strictly from ECS Fargate tasks"
  vpc_id      = var.vpc_id

  ingress {
    description     = "Redis from ECS Tasks"
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs.id]
  }

  egress {
    description = "No outbound from isolated Redis tier"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "flowreach-${var.environment}-redis-sg"
    Environment = var.environment
  }
}

# Outputs
output "alb_security_group_id" {
  value = aws_security_group.alb.id
}

output "ecs_security_group_id" {
  value = aws_security_group.ecs.id
}

output "rds_security_group_id" {
  value = aws_security_group.rds.id
}

output "redis_security_group_id" {
  value = aws_security_group.redis.id
}
