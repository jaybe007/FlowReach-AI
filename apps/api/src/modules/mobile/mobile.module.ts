import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { MobileController } from './controllers/mobile.controller';
import { MobileDeviceService } from './services/mobile-device.service';
import { MobilePushService } from './services/mobile-push.service';
import { MobileNotificationService } from './services/mobile-notification.service';
import { MobileSyncService } from './services/mobile-sync.service';
import { MobileDashboardService } from './services/mobile-dashboard.service';

@Module({
  imports: [PrismaModule],
  controllers: [MobileController],
  providers: [
    MobileDeviceService,
    MobilePushService,
    MobileNotificationService,
    MobileSyncService,
    MobileDashboardService,
  ],
  exports: [
    MobileDeviceService,
    MobilePushService,
    MobileNotificationService,
    MobileSyncService,
    MobileDashboardService,
  ],
})
export class MobileModule {}
