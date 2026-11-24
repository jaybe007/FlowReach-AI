# =================================================================================================
# FLOWREACH AI - TERRAFORM ECS FARGATE MODULE
# Serverless ECS Cluster, Task Definitions for API, Worker & Web, Rolling Deployments & Auto-Scaling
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

variable "private_subnet_ids" {
  type        = list(string)
  description = "Private Subnet IDs for ECS Tasks"
}

variable "security_group_id" {
  type        = string
  description = "ECS Security Group ID"
}

variable "execution_role_arn" {
  type        = string
  description = "Task Execution Role ARN"
}

variable "task_role_arn" {
  type        = string
  description = "Task Role ARN"
}

variable "api_target_group_arn" {
  type        = string
  description = "Target Group ARN for API"
}

variable "web_target_group_arn" {
  type        = string
  description = "Target Group ARN for Web"
}

variable "api_image" {
  type        = string
  description = "Docker image URI for API"
}

variable "worker_image" {
  type        = string
  description = "Docker image URI for Worker"
}

variable "web_image" {
  type        = string
  description = "Docker image URI for Web"
}

variable "api_desired_count" {
  type        = number
  default     = 2
}

variable "worker_desired_count" {
  type        = number
  default     = 2
}

variable "web_desired_count" {
  type        = number
  default     = 2
}

# 1. ECS Cluster
resource "aws_ecs_cluster" "main" {
  name = "flowreach-${var.environment}-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = {
    Name        = "flowreach-${var.environment}-cluster"
    Environment = var.environment
    ManagedBy   = "Terraform"
    Owner       = "Cloud Current International Limited"
  }
}

# 2. CloudWatch Log Group for ECS
resource "aws_cloudwatch_log_group" "ecs" {
  name              = "/ecs/flowreach-${var.environment}"
  retention_in_days = var.environment == "production" ? 30 : 7

  tags = {
    Environment = var.environment
  }
}

# 3. API Task Definition
resource "aws_ecs_task_definition" "api" {
  family                   = "flowreach-${var.environment}-api"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "1024" # 1 vCPU
  memory                   = "2048" # 2 GB RAM
  execution_role_arn       = var.execution_role_arn
  task_role_arn            = var.task_role_arn

  container_definitions = jsonencode([
    {
      name      = "api"
      image     = var.api_image
      essential = true
      portMappings = [
        {
          containerPort = 3000
          hostPort      = 3000
          protocol      = "tcp"
        }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.ecs.name
          "awslogs-region"        = "us-east-1"
          "awslogs-stream-prefix" = "api"
        }
      }
      healthCheck = {
        command     = ["CMD-SHELL", "wget --no-verbose --tries=1 --spider http://localhost:3000/api/v1/health || exit 1"]
        interval    = 30
        timeout     = 5
        retries     = 3
        startPeriod = 60
      }
    }
  ])
}

# 4. API ECS Service
resource "aws_ecs_service" "api" {
  name            = "flowreach-${var.environment}-api"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.api.arn
  desired_count   = var.api_desired_count
  launch_type     = "FARGATE"

  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [var.security_group_id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = var.api_target_group_arn
    container_name   = "api"
    container_port   = 3000
  }
}

# 5. Worker Task Definition
resource "aws_ecs_task_definition" "worker" {
  family                   = "flowreach-${var.environment}-worker"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "1024"
  memory                   = "2048"
  execution_role_arn       = var.execution_role_arn
  task_role_arn            = var.task_role_arn

  container_definitions = jsonencode([
    {
      name      = "worker"
      image     = var.worker_image
      essential = true
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.ecs.name
          "awslogs-region"        = "us-east-1"
          "awslogs-stream-prefix" = "worker"
        }
      }
    }
  ])
}

# 6. Worker ECS Service
resource "aws_ecs_service" "worker" {
  name            = "flowreach-${var.environment}-worker"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.worker.arn
  desired_count   = var.worker_desired_count
  launch_type     = "FARGATE"

  deployment_minimum_healthy_percent = 50
  deployment_maximum_percent         = 200

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [var.security_group_id]
    assign_public_ip = false
  }
}

# 7. Web Task Definition
resource "aws_ecs_task_definition" "web" {
  family                   = "flowreach-${var.environment}-web"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "512"
  memory                   = "1024"
  execution_role_arn       = var.execution_role_arn
  task_role_arn            = var.task_role_arn

  container_definitions = jsonencode([
    {
      name      = "web"
      image     = var.web_image
      essential = true
      portMappings = [
        {
          containerPort = 80
          hostPort      = 80
          protocol      = "tcp"
        }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.ecs.name
          "awslogs-region"        = "us-east-1"
          "awslogs-stream-prefix" = "web"
        }
      }
    }
  ])
}

# 8. Web ECS Service
resource "aws_ecs_service" "web" {
  name            = "flowreach-${var.environment}-web"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.web.arn
  desired_count   = var.web_desired_count
  launch_type     = "FARGATE"

  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [var.security_group_id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = var.web_target_group_arn
    container_name   = "web"
    container_port   = 80
  }
}

# Outputs
output "cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "api_service_name" {
  value = aws_ecs_service.api.name
}

output "worker_service_name" {
  value = aws_ecs_service.worker.name
}

output "web_service_name" {
  value = aws_ecs_service.web.name
}
