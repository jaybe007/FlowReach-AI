import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { OrganisationsModule } from '../organisations/organisations.module';
import { CommercialCustomerLifecycleService } from './services/commercial-customer-lifecycle.service';
import { CommercialOnboardingService } from './services/commercial-onboarding.service';
import { CommercialVerificationService } from './services/commercial-verification.service';
import { CommercialPrivacyService } from './services/commercial-privacy.service';
import { CommercialCustomerController } from './controllers/commercial-customer.controller';
import { CommercialOnboardingController } from './controllers/commercial-onboarding.controller';
import { CommercialVerificationController } from './controllers/commercial-verification.controller';
import { CommercialPrivacyController } from './controllers/commercial-privacy.controller';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    OrganisationsModule,
  ],
  controllers: [
    CommercialCustomerController,
    CommercialOnboardingController,
    CommercialVerificationController,
    CommercialPrivacyController,
  ],
  providers: [
    CommercialCustomerLifecycleService,
    CommercialOnboardingService,
    CommercialVerificationService,
    CommercialPrivacyService,
  ],
  exports: [
    CommercialCustomerLifecycleService,
    CommercialOnboardingService,
    CommercialVerificationService,
    CommercialPrivacyService,
  ],
})
export class CommercialCustomersModule {}
