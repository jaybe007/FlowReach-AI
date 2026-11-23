import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  Headers,
  Req,
  Res,
  HttpStatus,
  Logger,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { WhatsAppChannelAdapter } from '../adapters/whatsapp.adapter';
import { CommunicationReplyService } from '../services/communication-reply.service';
import { CommunicationComplianceService } from '../services/communication-compliance.service';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CommunicationChannel,
  MessageDeliveryStatus,
} from '@flowreach/shared';

@ApiTags('communication-webhooks')
@Controller('communication')
export class CommunicationWebhookController {
  private readonly logger = new Logger(CommunicationWebhookController.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappAdapter: WhatsAppChannelAdapter,
    private readonly replyService: CommunicationReplyService,
    private readonly complianceService: CommunicationComplianceService,
  ) {}

  /**
   * Meta WhatsApp Webhook Verification Handshake
   * Required by Meta during webhook subscription setup
   */
  @Get('webhooks/whatsapp')
  @ApiOperation({ summary: 'Meta WhatsApp Webhook Verification Handshake' })
  verifyWhatsAppWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: Response,
  ) {
    const verified = this.whatsappAdapter.verifyWebhookChallenge(mode, token, challenge);
    if (verified) {
      return res.status(HttpStatus.OK).send(verified);
    }
    return res.status(HttpStatus.FORBIDDEN).send('Verification token mismatch');
  }

  /**
   * Meta WhatsApp Inbound Events & Status Updates
   * Validates HMAC-SHA256 signature and updates delivery receipts or routes inbound replies
   */
  @Post('webhooks/whatsapp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Meta WhatsApp Inbound Events and Delivery Receipts' })
  async handleWhatsAppWebhook(
    @Req() req: Request,
    @Body() body: any,
    @Headers('x-hub-signature-256') signature?: string,
  ) {
    // 1. Signature validation
    const rawBody = (req as any).rawBody || JSON.stringify(body);
    const isValid = this.whatsappAdapter.verifySignature(rawBody, signature);
    if (!isValid) {
      this.logger.warn('Rejected WhatsApp webhook with invalid HMAC signature');
      return { status: 'invalid_signature' };
    }

    // 2. Parse payload
    const { statuses, messages } = this.whatsappAdapter.parseWebhookPayload(body);

    // 3. Process delivery status receipts (sent, delivered, read, failed)
    for (const statusItem of statuses) {
      try {
        const existingMsg = await this.prisma.communicationMessage.findFirst({
          where: { providerMessageId: statusItem.providerMessageId },
        });

        if (existingMsg) {
          await this.prisma.communicationMessage.update({
            where: { id: existingMsg.id },
            data: {
              status: statusItem.status,
              deliveredAt:
                statusItem.status === MessageDeliveryStatus.DELIVERED
                  ? statusItem.timestamp
                  : existingMsg.deliveredAt,
              readAt:
                statusItem.status === MessageDeliveryStatus.READ
                  ? statusItem.timestamp
                  : existingMsg.readAt,
              errorMessage: statusItem.error || existingMsg.errorMessage,
            },
          });

          await this.prisma.communicationMessageEvent.create({
            data: {
              messageId: existingMsg.id,
              eventType: statusItem.status,
              rawPayload: {
                timestamp: statusItem.timestamp,
                recipientPhone: statusItem.recipientPhone,
                error: statusItem.error,
              },
            },
          });
        }
      } catch (err: any) {
        this.logger.error(`Error updating message status from WA webhook: ${err.message}`);
      }
    }

    // 4. Process inbound messages from prospects/customers
    for (const incoming of messages) {
      try {
        const channelAccount = await this.prisma.communicationChannelAccount.findFirst({
          where: { channel: 'whatsapp', isActive: true },
        });

        const orgId = channelAccount?.organisationId;
        if (!orgId) {
          this.logger.warn(`No active WhatsApp channel account found for inbound message from ${incoming.fromPhone}`);
          continue;
        }

        await this.replyService.handleInboundReply({
          organisationId: orgId,
          channel: CommunicationChannel.WHATSAPP,
          fromAddress: incoming.fromPhone,
          providerMessageId: incoming.providerMessageId,
          text: incoming.text,
          rawPayload: incoming,
        });
      } catch (err: any) {
        this.logger.error(`Error processing inbound WA message: ${err.message}`);
      }
    }

    return { status: 'processed', statusesCount: statuses.length, messagesCount: messages.length };
  }

  /**
   * Inbound Email / Delivery Receipt Webhook
   */
  @Post('webhooks/email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Email Inbound Message and Delivery Receipt Webhook' })
  async handleEmailWebhook(@Body() body: any) {
    this.logger.log(`Received email webhook: ${JSON.stringify(body).slice(0, 150)}`);

    // Handle delivery / bounce receipts
    if (body.event === 'delivered' || body.event === 'bounce' || body.event === 'opened') {
      const providerMsgId = body['message-id'] || body.messageId;
      if (providerMsgId) {
        const msg = await this.prisma.communicationMessage.findFirst({
          where: { providerMessageId: providerMsgId },
        });

        if (msg) {
          let newStatus = msg.status;
          if (body.event === 'delivered') newStatus = MessageDeliveryStatus.DELIVERED;
          if (body.event === 'bounce') newStatus = MessageDeliveryStatus.BOUNCED;
          if (body.event === 'opened') newStatus = MessageDeliveryStatus.READ;

          await this.prisma.communicationMessage.update({
            where: { id: msg.id },
            data: {
              status: newStatus,
              deliveredAt: body.event === 'delivered' ? new Date() : msg.deliveredAt,
              readAt: body.event === 'opened' ? new Date() : msg.readAt,
            },
          });
        }
      }
      return { status: 'ok' };
    }

    // Handle incoming reply email
    if (body.from && body.text) {
      const channelAccount = await this.prisma.communicationChannelAccount.findFirst({
        where: { channel: 'email', isActive: true },
      });

      if (channelAccount) {
        await this.replyService.handleInboundReply({
          organisationId: channelAccount.organisationId,
          channel: CommunicationChannel.EMAIL,
          fromAddress: body.from,
          toAddress: body.to,
          subject: body.subject,
          text: body.text,
          providerMessageId: body.messageId,
          rawPayload: body,
        });
      }
    }

    return { status: 'ok' };
  }

  /**
   * Public Unsubscribe Handler (Compliant CAN-SPAM / GDPR / NDPA one-click link)
   */
  @Get('unsubscribe')
  @ApiOperation({ summary: 'One-click unsubscribe endpoint for compliance' })
  async handleUnsubscribe(
    @Query('target') target: string,
    @Query('org') orgId?: string,
    @Res() res?: Response,
  ) {
    if (!target) {
      return res?.status(HttpStatus.BAD_REQUEST).send('Target email or address is required.');
    }

    try {
      let organisationId = orgId;
      if (!organisationId) {
        const lead = await this.prisma.lead.findFirst({
          where: { businessEmail: { equals: target, mode: 'insensitive' } },
        });
        organisationId = lead?.organisationId;
      }

      if (organisationId) {
        await this.complianceService.addSuppression(organisationId, {
          channel: CommunicationChannel.EMAIL,
          targetAddress: target,
          reason: 'One-click unsubscribe web action',
          source: 'web_unsubscribe_link',
        });
      }

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Unsubscribed Successfully - FlowReach AI</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0b0f19; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            .card { background: #151d2f; border: 1px solid #1e293b; border-radius: 12px; padding: 40px; max-width: 480px; text-align: center; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
            h1 { color: #38bdf8; font-size: 24px; margin-bottom: 12px; }
            p { color: #94a3b8; font-size: 15px; line-height: 1.6; }
            .badge { display: inline-block; background: rgba(56, 189, 248, 0.1); color: #38bdf8; padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="badge">Unsubscribe Confirmed</div>
            <h1>Preferences Updated</h1>
            <p><strong>${target}</strong> has been successfully removed from our outreach lists. You will receive no further automated marketing communications.</p>
            <p style="font-size: 13px; color: #64748b; margin-top: 24px;">FlowReach AI &bull; Cloud Current International Limited</p>
          </div>
        </body>
        </html>
      `;

      return res?.status(HttpStatus.OK).type('text/html').send(html);
    } catch (err: any) {
      this.logger.error(`Unsubscribe error: ${err.message}`);
      return res?.status(HttpStatus.INTERNAL_SERVER_ERROR).send('An error occurred updating preferences.');
    }
  }
}
