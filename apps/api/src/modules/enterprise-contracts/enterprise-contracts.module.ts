// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS & PROVISIONING MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { EnterpriseLicensingModule } from '../enterprise-licensing/enterprise-licensing.module';
import { ContractsAdminController } from './controllers/contracts-admin.controller';
import { CustomerContractsController } from './controllers/customer-contracts.controller';
import { CommercialContractService } from './services/commercial-contract.service';
import { EnterpriseProvisioningService } from './services/enterprise-provisioning.service';

@Module({
  imports: [PrismaModule, EnterpriseLicensingModule],
  controllers: [ContractsAdminController, CustomerContractsController],
  providers: [CommercialContractService, EnterpriseProvisioningService],
  exports: [CommercialContractService, EnterpriseProvisioningService],
})
export class EnterpriseContractsModule {}
