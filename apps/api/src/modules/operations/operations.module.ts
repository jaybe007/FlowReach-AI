import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { HealthMonitorService } from './services/health-monitor.service';
import { DeploymentManagerService } from './services/deployment-manager.service';
import { AlertIncidentService } from './services/alert-incident.service';
import { BackupRecoveryService } from './services/backup-recovery.service';
import { CostResourceService } from './services/cost-resource.service';
import { OperationsController } from './controllers/operations.controller';
import { StructuredLoggingInterceptor } from './interceptors/logging.interceptor';

@Module({
  imports: [PrismaModule],
  controllers: [OperationsController],
  providers: [
    HealthMonitorService,
    DeploymentManagerService,
    AlertIncidentService,
    BackupRecoveryService,
    CostResourceService,
    StructuredLoggingInterceptor,
  ],
  exports: [
    HealthMonitorService,
    DeploymentManagerService,
    AlertIncidentService,
    BackupRecoveryService,
    CostResourceService,
  ],
})
export class OperationsModule {}
