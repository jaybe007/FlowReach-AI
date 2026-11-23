import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Headers,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CustomerPortalService } from '../services/customer-portal.service';
import { CustomerKnowledgeService } from '../services/customer-knowledge.service';
import { CustomerFeedbackService } from '../services/customer-feedback.service';
import {
  RequestPortalAccessDto,
  PortalSubmitTicketDto,
  SubmitFeedbackDto,
} from '../dto/customer-success.dto';

@ApiTags('Customer Portal')
@Controller('customer-portal')
export class CustomerPortalController {
  constructor(
    private readonly portalService: CustomerPortalService,
    private readonly knowledgeService: CustomerKnowledgeService,
    private readonly feedbackService: CustomerFeedbackService,
  ) {}

  @Post('auth/session')
  @ApiOperation({ summary: 'Request customer portal session access' })
  async requestSession(@Body() dto: RequestPortalAccessDto) {
    return this.portalService.requestPortalSession(dto);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get client portal dashboard' })
  async getDashboard(@Headers('x-portal-token') token?: string) {
    if (!token) throw new UnauthorizedException('Missing x-portal-token header');
    return this.portalService.getPortalDashboard(token);
  }

  @Post('tickets')
  @ApiOperation({ summary: 'Client submits support ticket from portal' })
  async submitTicket(
    @Headers('x-portal-token') token: string,
    @Body() dto: PortalSubmitTicketDto,
  ) {
    if (!token) throw new UnauthorizedException('Missing x-portal-token header');
    return this.portalService.portalSubmitTicket(token, dto);
  }

  @Post('tickets/:id/comments')
  @ApiOperation({ summary: 'Client replies to support ticket' })
  async addComment(
    @Headers('x-portal-token') token: string,
    @Param('id') ticketId: string,
    @Body('commentBody') commentBody: string,
  ) {
    if (!token) throw new UnauthorizedException('Missing x-portal-token header');
    return this.portalService.portalAddTicketComment(token, ticketId, commentBody);
  }

  @Get('knowledge/articles')
  @ApiOperation({ summary: 'Browse published customer knowledge articles' })
  async listArticles(
    @Headers('x-portal-token') token: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    if (!token) throw new UnauthorizedException('Missing x-portal-token header');
    const { customer } = await this.portalService.validateSession(token);
    return this.knowledgeService.listArticles(customer.organisationId, {
      category,
      search,
      isCustomerVisibleOnly: true,
    });
  }

  @Get('knowledge/articles/:id')
  @ApiOperation({ summary: 'View single published knowledge article' })
  async getArticle(
    @Headers('x-portal-token') token: string,
    @Param('id') id: string,
  ) {
    if (!token) throw new UnauthorizedException('Missing x-portal-token header');
    const { customer } = await this.portalService.validateSession(token);
    return this.knowledgeService.getArticleById(customer.organisationId, id, true);
  }

  @Post('surveys/:surveyId/feedback')
  @ApiOperation({ summary: 'Submit survey feedback from portal' })
  async submitFeedback(
    @Headers('x-portal-token') token: string,
    @Param('surveyId') surveyId: string,
    @Body() dto: SubmitFeedbackDto,
  ) {
    if (!token) throw new UnauthorizedException('Missing x-portal-token header');
    const { customer } = await this.portalService.validateSession(token);
    return this.feedbackService.submitFeedback(customer.organisationId, surveyId, {
      ...dto,
      customerId: customer.id,
    });
  }
}
