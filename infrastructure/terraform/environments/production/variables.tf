variable "aws_region" {
  type        = string
  default     = "us-east-1"
  description = "Target AWS deployment region"
}

variable "aws_account_id" {
  type        = string
  description = "Target AWS Account ID"
}

variable "db_master_password" {
  type        = string
  sensitive   = true
  description = "Production RDS PostgreSQL administrator password"
}

variable "redis_auth_token" {
  type        = string
  sensitive   = true
  description = "Production ElastiCache Redis auth token"
}

variable "acm_certificate_arn" {
  type        = string
  default     = ""
  description = "ACM Certificate ARN for flowreach.ai domain"
}

variable "api_image" {
  type        = string
  description = "ECR Image URI for FlowReach API container"
}

variable "worker_image" {
  type        = string
  description = "ECR Image URI for FlowReach Worker container"
}

variable "web_image" {
  type        = string
  description = "ECR Image URI for FlowReach Web container"
}

variable "alert_email" {
  type        = string
  default     = "devops-alerts@cloudcurrent.com"
  description = "Email address for high-priority operational alerts"
}
