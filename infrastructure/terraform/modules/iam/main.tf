# =================================================================================================
# FLOWREACH AI - TERRAFORM IAM ROLES MODULE
# Least-Privilege IAM Roles for ECS Task Execution, CloudWatch Logs, Secrets Manager & S3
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

variable "s3_bucket_arn" {
  type        = string
  description = "ARN of S3 storage bucket"
}

# 1. ECS Task Execution Role (Allows ECS to pull images from ECR and write logs to CloudWatch)
resource "aws_iam_role" "ecs_execution" {
  name = "flowreach-${var.environment}-ecs-execution-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })

  tags = {
    Name        = "flowreach-${var.environment}-ecs-execution-role"
    Environment = var.environment
  }
}

resource "aws_iam_role_policy_attachment" "ecs_execution_standard" {
  role       = aws_iam_role.ecs_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# 2. Policy for Task Execution to read Secrets Manager secrets
resource "aws_iam_policy" "secrets_read" {
  name        = "flowreach-${var.environment}-secrets-read-policy"
  description = "Allows ECS agent to resolve runtime environment secrets from Secrets Manager"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue",
          "kms:Decrypt"
        ]
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_execution_secrets" {
  role       = aws_iam_role.ecs_execution.name
  policy_arn = aws_iam_policy.secrets_read.policy_arn
}

# 3. ECS Task Application Role (What the running application container is allowed to do)
resource "aws_iam_role" "ecs_task" {
  name = "flowreach-${var.environment}-ecs-task-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })

  tags = {
    Name        = "flowreach-${var.environment}-ecs-task-role"
    Environment = var.environment
  }
}

# Policy allowing app to access S3 storage bucket and publish CloudWatch metrics
resource "aws_iam_policy" "ecs_task_policy" {
  name        = "flowreach-${var.environment}-app-policy"
  description = "Permits application to interact with S3 media/backups and CloudWatch telemetry"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:ListBucket"
        ]
        Resource = [
          var.s3_bucket_arn,
          "${var.s3_bucket_arn}/*"
        ]
      },
      {
        Effect = "Allow"
        Action = [
          "cloudwatch:PutMetricData"
        ]
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_task_attachment" {
  role       = aws_iam_role.ecs_task.name
  policy_arn = aws_iam_policy.ecs_task_policy.policy_arn
}

# Outputs
output "execution_role_arn" {
  value = aws_iam_role.ecs_execution.arn
}

output "task_role_arn" {
  value = aws_iam_role.ecs_task.arn
}
