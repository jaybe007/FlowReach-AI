# FlowReach AI – Phase 13 Security Operations (SecOps) Guide
## IAM Least Privilege, AWS Secrets Manager, WAF Rules, KMS Key Management & Image Hardening

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Identity & Access Management (IAM) Least Privilege

FlowReach AI strictly segregates ECS operational permissions into two distinct roles:

1. **ECS Task Execution Role (`flowreach-prod-ecs-execution-role`):**
   - Assumed by the AWS ECS Agent.
   - Permissions limited to: pulling container images from Amazon ECR, writing container stdout logs to CloudWatch Logs, and reading secrets from AWS Secrets Manager.
2. **ECS Task Role (`flowreach-prod-ecs-task-role`):**
   - Assumed by the running application code.
   - Permissions strictly scoped to: read/write access to the tenant S3 bucket (`flowreach-production-storage-*`) and publishing metrics to CloudWatch.
   - **Zero administrative access** to AWS IAM, VPC, or RDS instance configurations.

---

## 2. Secrets Management & Vaulting

- **No Plaintext Secrets in Repositories:** All API keys, database credentials, and signing secrets are managed via AWS Secrets Manager or encrypted SSM Parameter Store.
- **Dynamic Secret Injection:** ECS Fargate tasks resolve secrets into container environment variables at launch time over private VPC endpoints.
- **Zero Logging Policy:** Structured JSON logger interceptors automatically mask fields matching `password`, `token`, `secret`, `clientSecret`, and `apiKey`.

---

## 3. Web Application Firewall (AWS WAF)

The internet-facing ALB is guarded by an AWS WAF WebACL enforcing 3 managed rule groups:
1. **AWSManagedRulesCommonRuleSet:** Blocks OWASP Top 10 exploits (command injection, path traversal).
2. **AWSManagedRulesKnownBadInputsRuleSet:** Blocks malformed URI patterns, illegal characters, and known exploit payloads.
3. **Volumetric Rate Limiting Rule:** Evaluates client IP address and throttles any IP exceeding 2,000 requests per 5 minutes with HTTP 429.

---

## 4. Container Image Hardening

- Built using minimal Alpine base images (`node:20-alpine`, `nginx:1.27-alpine`).
- Production containers execute as the unprivileged user `node` (UID 1000).
- Root file systems are mounted read-only where possible.
- Images scanned on every build using **Trivy** in the CI/CD pipeline.
