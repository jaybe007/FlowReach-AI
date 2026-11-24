# FlowReach AI – Phase 13 Infrastructure as Code (IaC) Guide
## Terraform Automation, Remote State Locking, Module Composition & Execution Procedures

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  
**Tool:** HashiCorp Terraform (v1.5.0+)  

---

## 1. Directory Structure

FlowReach AI's Terraform codebase is modular and reusable:

```
infrastructure/terraform/
├── modules/
│   ├── vpc/             # VPC, subnets, IGW, NAT Gateways
│   ├── security/        # Security groups for ALB, ECS, RDS, Redis
│   ├── alb/             # Application Load Balancer, target groups, listeners
│   ├── ecs/             # ECS cluster, task definitions, Fargate services
│   ├── rds/             # RDS PostgreSQL Multi-AZ instance & subnet groups
│   ├── elasticache/     # ElastiCache Redis replication group
│   ├── s3/              # Private S3 bucket with versioning & encryption
│   ├── iam/             # ECS execution & task least-privilege roles
│   └── monitoring/      # CloudWatch log groups, alarms & SNS topics
└── environments/
    ├── production/      # Production environment orchestration
    │   ├── main.tf
    │   ├── variables.tf
    │   ├── outputs.tf
    │   └── terraform.tfvars.example
    └── staging/         # Staging environment orchestration
        └── main.tf
```

---

## 2. Remote State Management & Locking

In production, Terraform state is stored securely in Amazon S3 with server-side encryption and state locking backed by Amazon DynamoDB:

```hcl
terraform {
  backend "s3" {
    bucket         = "flowreach-production-terraform-state"
    key            = "production/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "flowreach-production-terraform-locks"
    encrypt        = true
  }
}
```

---

## 3. Deployment Commands

### 3.1 Initializing Terraform
```bash
cd infrastructure/terraform/environments/production
terraform init
```

### 3.2 Reviewing Infrastructure Plan
```bash
terraform plan -var-file="terraform.tfvars" -out="prod.tfplan"
```

### 3.3 Applying Changes (Requires Operator Confirmation)
```bash
terraform apply "prod.tfplan"
```

---

## 4. Safety & Governance Rules

1. **Never Commit `terraform.tfvars`:** Production credentials and secrets must only be passed via CI/CD secrets or local uncommitted files.
2. **Review Output Plans:** Always inspect additions (`+`), modifications (`~`), and destructions (`-`) in `terraform plan` before applying.
3. **No Unapproved Production Destroys:** Running `terraform destroy` against the production environment is strictly forbidden without signed corporate authorization.
