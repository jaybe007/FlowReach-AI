# =================================================================================================
# FLOWREACH AI - TERRAFORM APPLICATION LOAD BALANCER MODULE
# Internet-facing ALB with HTTPS Listener, Target Groups for API & Web, Health Checks & TLS 1.3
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

variable "vpc_id" {
  type        = string
  description = "VPC ID"
}

variable "public_subnet_ids" {
  type        = list(string)
  description = "Public subnet IDs for ALB placement"
}

variable "security_group_id" {
  type        = string
  description = "ALB Security Group ID"
}

variable "certificate_arn" {
  type        = string
  default     = ""
  description = "ACM SSL/TLS Certificate ARN for HTTPS listener"
}

# 1. Application Load Balancer
resource "aws_lb" "main" {
  name               = "flowreach-${var.environment}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [var.security_group_id]
  subnets            = var.public_subnet_ids

  enable_deletion_protection = var.environment == "production" ? true : false
  drop_invalid_header_fields = true

  tags = {
    Name        = "flowreach-${var.environment}-alb"
    Environment = var.environment
    ManagedBy   = "Terraform"
    Owner       = "Cloud Current International Limited"
  }
}

# 2. Target Group for Backend API (Port 3000)
resource "aws_lb_target_group" "api" {
  name        = "flowreach-${var.environment}-api-tg"
  port        = 3000
  protocol    = "HTTP"
  vpc_id      = var.vpc_id
  target_type = "ip"

  health_check {
    enabled             = true
    path                = "/api/v1/health"
    port                = "3000"
    protocol            = "HTTP"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
    matcher             = "200"
  }

  deregistration_delay = 30

  tags = {
    Name        = "flowreach-${var.environment}-api-tg"
    Environment = var.environment
  }
}

# 3. Target Group for Frontend Web (Port 80)
resource "aws_lb_target_group" "web" {
  name        = "flowreach-${var.environment}-web-tg"
  port        = 80
  protocol    = "HTTP"
  vpc_id      = var.vpc_id
  target_type = "ip"

  health_check {
    enabled             = true
    path                = "/"
    port                = "80"
    protocol            = "HTTP"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
    matcher             = "200,304"
  }

  deregistration_delay = 30

  tags = {
    Name        = "flowreach-${var.environment}-web-tg"
    Environment = var.environment
  }
}

# 4. HTTP Listener (Port 80 - Redirects to HTTPS or forwards if no cert configured)
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = var.certificate_arn != "" ? "redirect" : "forward"
    target_group_arn = var.certificate_arn == "" ? aws_lb_target_group.web.arn : null

    dynamic "redirect" {
      for_each = var.certificate_arn != "" ? [1] : []
      content {
        port        = "443"
        protocol    = "HTTPS"
        status_code = "HTTP_301"
      }
    }
  }
}

# 5. HTTPS Listener (Port 443 - Active when ACM cert is provided)
resource "aws_lb_listener" "https" {
  count             = var.certificate_arn != "" ? 1 : 0
  load_balancer_arn = aws_lb.main.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.certificate_arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.web.arn
  }
}

# 6. Path-based routing rules for API (`/api/*` routes to backend API target group)
resource "aws_lb_listener_rule" "api_routing" {
  count        = var.certificate_arn != "" ? 1 : 0
  listener_arn = aws_lb_listener.https[0].arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api.arn
  }

  condition {
    path_pattern {
      values = ["/api/*", "/oauth/*"]
    }
  }
}

# Outputs
output "alb_arn" {
  value = aws_lb.main.arn
}

output "alb_dns_name" {
  value = aws_lb.main.dns_name
}

output "alb_zone_id" {
  value = aws_lb.main.zone_id
}

output "api_target_group_arn" {
  value = aws_lb_target_group.api.arn
}

output "web_target_group_arn" {
  value = aws_lb_target_group.web.arn
}
