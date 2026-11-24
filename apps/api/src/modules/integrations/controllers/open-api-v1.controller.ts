import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  Req,
} from '@nestjs/common';
import { OpenApiAuthGuard } from '../guards/open-api-auth.guard';
import { RequireScopesGuard } from '../guards/require-scopes.guard';
import { RequireScopes } from '../decorators/require-scopes.decorator';
import { ApiUsageInterceptor } from '../interceptors/api-usage.interceptor';
import { OpenApiResourceService } from '../services/open-api-resource.service';
import {
  OpenApiQueryDto,
  CreateOpenApiLeadDto,
  UpdateOpenApiLeadDto,
  CreateOpenApiOpportunityDto,
  CreateOpenApiTicketDto,
} from '../dto/integrations.dto';

@Controller('api/v1')
@UseGuards(OpenApiAuthGuard, RequireScopesGuard)
@UseInterceptors(ApiUsageInterceptor)
export class OpenApiV1Controller {
  constructor(private readonly resourceService: OpenApiResourceService) {}

  private envelope(data: any, meta: any = {}) {
    return {
      success: true,
      data,
      meta: {
        version: 'v1',
        timestamp: new Date().toISOString(),
        ...meta,
      },
    };
  }

  // =========================================================================
  // LEADS ENDPOINTS
  // =========================================================================

  @Get('leads')
  @RequireScopes('leads:read')
  async listLeads(@Req() req: any, @Query() query: OpenApiQueryDto) {
    const result = await this.resourceService.listLeads(req.tenantId, query);
    return this.envelope(result.data, { pagination: result.pagination });
  }

  @Get('leads/:id')
  @RequireScopes('leads:read')
  async getLead(@Req() req: any, @Param('id') id: string) {
    const lead = await this.resourceService.getLead(req.tenantId, id);
    return this.envelope(lead);
  }

  @Post('leads')
  @RequireScopes('leads:write')
  async createLead(@Req() req: any, @Body() dto: CreateOpenApiLeadDto) {
    const lead = await this.resourceService.createLead(req.tenantId, dto);
    return this.envelope(lead);
  }

  @Patch('leads/:id')
  @RequireScopes('leads:write')
  async updateLead(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateOpenApiLeadDto,
  ) {
    const lead = await this.resourceService.updateLead(req.tenantId, id, dto);
    return this.envelope(lead);
  }

  // =========================================================================
  // OPPORTUNITIES ENDPOINTS
  // =========================================================================

  @Get('opportunities')
  @RequireScopes('opportunities:read')
  async listOpportunities(@Req() req: any, @Query() query: OpenApiQueryDto) {
    const result = await this.resourceService.listOpportunities(req.tenantId, query);
    return this.envelope(result.data, { pagination: result.pagination });
  }

  @Post('opportunities')
  @RequireScopes('opportunities:write')
  async createOpportunity(
    @Req() req: any,
    @Body() dto: CreateOpenApiOpportunityDto,
  ) {
    const opp = await this.resourceService.createOpportunity(req.tenantId, dto);
    return this.envelope(opp);
  }

  // =========================================================================
  // CUSTOMERS ENDPOINTS
  // =========================================================================

  @Get('customers')
  @RequireScopes('customers:read')
  async listCustomers(@Req() req: any, @Query() query: OpenApiQueryDto) {
    const result = await this.resourceService.listCustomers(req.tenantId, query);
    return this.envelope(result.data, { pagination: result.pagination });
  }

  // =========================================================================
  // SUPPORT TICKETS ENDPOINTS
  // =========================================================================

  @Get('tickets')
  @RequireScopes('tickets:read')
  async listTickets(@Req() req: any, @Query() query: OpenApiQueryDto) {
    const result = await this.resourceService.listTickets(req.tenantId, query);
    return this.envelope(result.data, { pagination: result.pagination });
  }

  @Post('tickets')
  @RequireScopes('tickets:write')
  async createTicket(@Req() req: any, @Body() dto: CreateOpenApiTicketDto) {
    const ticket = await this.resourceService.createTicket(req.tenantId, dto);
    return this.envelope(ticket);
  }
}
