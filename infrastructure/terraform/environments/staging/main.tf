# =================================================================================================
# FLOWREACH AI - STAGING AWS INFRASTRUCTURE
# Cost-optimized staging environment with single-AZ DB and scaled-down containers
# =================================================================================================

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Staging S3 Backend with DynamoDB State Locking (Configurable per deployment)
  # backend "s3" {
  #   bucket         = "flowreach-staging-terraform-state"
  #   key            = "staging/terraform.tfstate"
  #   region         = "us-east-1"
  #   dynamodb_table = "flowreach-staging-terraform-locks"
  #   encrypt        = true
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Environment = "staging"
      ManagedBy   = "Terraform"
      Owner       = "Cloud Current International Limited"
      Product     = "FlowReach AI"
    }
  }
}

# 1. Networking (VPC, Subnets)
module "vpc" {
  source                    = "../../modules/vpc"
  environment               = "staging"
  vpc_cidr                  = "10.50.0.0/16"
  availability_zones        = ["us-east-1a", "us-east-1b"]
  public_subnet_cidrs       = ["10.50.1.0/24", "10.50.2.0/24"]
  private_app_subnet_cidrs   = ["10.50.10.0/24", "10.50.11.0/24"]
  private_data_subnet_cidrs  = ["10.50.20.0/24", "10.50.21.0/24"]
}

# 2. Security Groups
module "security" {
  source      = "../../modules/security"
  environment = "staging"
  vpc_id      = module.vpc.vpc_id
}

# 3. S3 Storage
module "s3" {
  source      = "../../modules/s3"
  environment = "staging"
  bucket_name = "flowreach-staging-storage-${var.aws_account_id}"
}

# 4. IAM Roles
module "iam" {
  source        = "../../modules/iam"
  environment   = "staging"
  s3_bucket_arn = module.s3.bucket_arn
}

# 5. RDS PostgreSQL 16 (Single-AZ for staging cost efficiency)
module "rds" {
  source                  = "../../modules/rds"
  environment             = "staging"
  subnet_ids              = module.vpc.private_data_subnet_ids
  security_group_id       = module.security.rds_security_group_id
  db_instance_class       = "db.t4g.small"
  allocated_storage       = 20
  max_allocated_storage   = 100
  multi_az                = false
  backup_retention_period = 7
  database_name           = "flowreach_staging"
  master_username         = "flowreach_admin"
  master_password         = var.db_master_password
}

# 6. ElastiCache Redis 7.2 (Single node for staging)
module "elasticache" {
  source             = "../../modules/elasticache"
  environment        = "staging"
  subnet_ids         = module.vpc.private_data_subnet_ids
  security_group_id  = module.security.redis_security_group_id
  node_type          = "cache.t4g.micro"
  num_cache_clusters = 1
  auth_token         = var.redis_auth_token
}

# 7. Application Load Balancer
module "alb" {
  source            = "../../modules/alb"
  environment       = "staging"
  vpc_id            = module.vpc.vpc_id
  public_subnet_ids = module.vpc.public_subnet_ids
  security_group_id = module.security.alb_security_group_id
  certificate_arn   = var.acm_certificate_arn
}

# 8. ECS Fargate Cluster & Services (Cost-optimized single-task staging)
module "ecs" {
  source               = "../../modules/ecs"
  environment          = "staging"
  private_subnet_ids   = module.vpc.private_app_subnet_ids
  security_group_id    = module.security.ecs_security_group_id
  execution_role_arn   = module.iam.execution_role_arn
  task_role_arn        = module.iam.task_role_arn
  api_target_group_arn = module.alb.api_target_group_arn
  web_target_group_arn = module.alb.web_target_group_arn

  api_image    = var.api_image
  worker_image = var.worker_image
  web_image    = var.web_image

  api_desired_count    = 1
  worker_desired_count = 1
  web_desired_count    = 1
}

# 9. CloudWatch Alarms & SNS Alerting
module "monitoring" {
  source              = "../../modules/monitoring"
  environment         = "staging"
  cluster_name        = module.ecs.cluster_name
  api_service_name    = module.ecs.api_service_name
  worker_service_name = module.ecs.worker_service_name
  rds_identifier      = "flowreach-staging-postgres"
  alert_email         = var.alert_email
}
