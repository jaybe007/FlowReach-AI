import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { DataSynchronisationService } from '../services/data-synchronisation.service';
import { CreateFieldMappingDto, TriggerSyncDto } from '../dto/integrations.dto';

@Controller('api/integrations/sync')
@UseGuards(JwtAuthGuard, TenantGuard)
export class IntegrationSyncController {
  constructor(private readonly syncService: DataSynchronisationService) {}

  @Post('installations/:id/mappings')
  async createFieldMapping(
    @Req() req: any,
    @Param('id') installationId: string,
    @Body() dto: CreateFieldMappingDto,
  ) {
    const mapping = await this.syncService.createFieldMapping(
      req.tenantId,
      installationId,
      dto,
    );
    return { success: true, data: mapping };
  }

  @Get('installations/:id/mappings')
  async getFieldMappings(
    @Req() req: any,
    @Param('id') installationId: string,
  ) {
    const mappings = await this.syncService.getFieldMappings(
      req.tenantId,
      installationId,
    );
    return { success: true, data: mappings };
  }

  @Post('installations/:id/trigger')
  async triggerSync(
    @Req() req: any,
    @Param('id') installationId: string,
    @Body() dto: TriggerSyncDto,
  ) {
    const result = await this.syncService.triggerSync(
      req.tenantId,
      installationId,
      dto,
    );
    return { success: true, data: result };
  }

  @Get('installations/:id/jobs')
  async listSyncJobs(
    @Param('id') installationId: string,
  ) {
    const jobs = await this.syncService.listSyncJobs(installationId);
    return { success: true, data: jobs };
  }
}
