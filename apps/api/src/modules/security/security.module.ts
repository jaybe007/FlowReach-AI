import { Module, Global } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { SecurityController } from './controllers/security.controller';

// Services
import { MfaService } from './services/mfa.service';
import { SessionSecurityService } from './services/session-security.service';
import { BruteForceProtectionService } from './services/brute-force-protection.service';
import { SecurityEventService } from './services/security-event.service';
import { SecurityAlertService } from './services/security-alert.service';
import { SecurityIncidentService } from './services/security-incident.service';
import { DataPrivacyDsrService } from './services/data-privacy-dsr.service';
import { AiGovernanceService } from './services/ai-governance.service';
import { ComplianceEvidenceService } from './services/compliance-evidence.service';
import { SecurityPolicyService } from './services/security-policy.service';
import { SecurityOverviewService } from './services/security-overview.service';

// Interceptors & Guards
import { SecurityHeadersInterceptor } from './interceptors/security-headers.interceptor';
import { MfaRequiredGuard } from './guards/mfa-required.guard';

@Global()
@Module({
  imports: [PrismaModule],
  controllers: [SecurityController],
  providers: [
    MfaService,
    SessionSecurityService,
    BruteForceProtectionService,
    SecurityEventService,
    SecurityAlertService,
    SecurityIncidentService,
    DataPrivacyDsrService,
    AiGovernanceService,
    ComplianceEvidenceService,
    SecurityPolicyService,
    SecurityOverviewService,
    SecurityHeadersInterceptor,
    MfaRequiredGuard,
  ],
  exports: [
    MfaService,
    SessionSecurityService,
    BruteForceProtectionService,
    SecurityEventService,
    SecurityAlertService,
    SecurityIncidentService,
    DataPrivacyDsrService,
    AiGovernanceService,
    ComplianceEvidenceService,
    SecurityPolicyService,
    SecurityOverviewService,
    SecurityHeadersInterceptor,
    MfaRequiredGuard,
  ],
})
export class SecurityModule {}
