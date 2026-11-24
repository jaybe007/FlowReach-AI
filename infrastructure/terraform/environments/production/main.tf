# =================================================================================================
# FLOWREACH AI - PRODUCTION AWS INFRASTRUCTURE
# Complete Enterprise Multi-AZ Architecture managed by Cloud Current International Limited
# =================================================================================================

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Production S3 Backend with DynamoDB State Locking (Configurable per deployment)
  # backend "s3" {
  #   bucket         = "flowreach-production-terraform-state"
  #   key            = "production/terraform.tfstate"
  #   region         = "us-east-1"
  #   dynamodb_table = "flowreach-production-terraform-locks"
  #   encrypt        = true
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Environment = "production"
      ManagedBy   = "Terraform"
      Owner       = "Cloud Current International Limited"
      Product     = "FlowReach AI"
    }
  }
}

# 1. Networking (VPC, Multi-AZ Subnets & NAT Gateway)
module "vpc" {
  source                    = "../../modules/vpc"
  environment               = "production"
  vpc_cidr                  = "10.100.0.0/16"
  availability_zones        = ["us-east-1a", "us-east-1b"]
  public_subnet_cidrs       = ["10.100.1.0/24", "10.100.2.0/24"]
  private_app_subnet_cidrs   = ["10.100.10.0/24", "10.100.11.0/24"]
  private_data_subnet_cidrs  = ["10.100.20.0/24", "10.100.21.0/24"]
}

# 2. Security Groups
module "security" {
  source      = "../../modules/security"
  environment = "production"
  vpc_id      = module.vpc.vpc_id
}

# 3. S3 Storage
module "s3" {
  source      = "../../modules/s3"
  environment = "production"
  bucket_name = "flowreach-production-storage-${var.aws_account_id}"
}

# 4. IAM Roles
module "iam" {
  source        = "../../modules/iam"
  environment   = "production"
  s3_bucket_arn = module.s3.bucket_arn
}

# 5. RDS PostgreSQL 16 (Multi-AZ)
module "rds" {
  source                  = "../../modules/rds"
  environment             = "production"
  subnet_ids              = module.vpc.private_data_subnet_ids
  security_group_id       = module.security.rds_security_group_id
  db_instance_class       = "db.t4g.large"
  allocated_storage       = 100
  max_allocated_storage   = 1000
  multi_az                = true
  backup_retention_period = 30
  database_name           = "flowreach_prod"
  master_username         = "flowreach_admin"
  master_password         = var.db_master_password
}

# 6. ElastiCache Redis 7.2
module "elasticache" {
  source             = "../../modules/elasticache"
  environment        = "production"
  subnet_ids         = module.vpc.private_data_subnet_ids
  security_group_id  = module.security.redis_security_group_id
  node_type          = "cache.t4g.medium"
  num_cache_clusters = 2
  auth_token         = var.redis_auth_token
}

# 7. Application Load Balancer
module "alb" {
  source            = "../../modules/alb"
  environment       = "production"
  vpc_id            = module.vpc.vpc_id
  public_subnet_ids = module.vpc.public_subnet_ids
  security_group_id = module.security.alb_security_group_id
  certificate_arn   = var.acm_certificate_arn
}

# 8. ECS Fargate Cluster & Services
module "ecs" {
  source               = "../../modules/ecs"
  environment          = "production"
  private_subnet_ids   = module.vpc.private_app_subnet_ids
  security_group_id    = module.security.ecs_security_group_id
  execution_role_arn   = module.iam.execution_role_arn
  task_role_arn        = module.iam.task_role_arn
  api_target_group_arn = module.alb.api_target_group_arn
  web_target_group_arn = module.alb.web_target_group_arn

  api_image            = var.api_image
  worker_image         = var.worker_image
  web_image            = var.web_image

  api_desired_count    = 3
  worker_desired_count = 3
  web_desired_count    = 2
}

# 9. CloudWatch Alarms & SNS Alerting
module "monitoring" {
  source              = "../../modules/monitoring"
  environment         = "production"
  cluster_name        = module.ecs.cluster_name
  api_service_name    = module.ecs.api_service_name
  worker_service_name = module.ecs.worker_service_name
  rds_identifier      = "flowreach-production-postgres"
  alert_email         = var.alert_email
}
