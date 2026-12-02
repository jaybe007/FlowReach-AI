import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { IIntegrationConnector } from '../connectors/connector.interface';
import { HubSpotConnector } from '../connectors/hubspot.connector';
import { SlackConnector } from '../connectors/slack.connector';
import { GoogleWorkspaceConnector } from '../connectors/google-workspace.connector';
import { GenericWebhookConnector } from '../connectors/generic-webhook.connector';
import { SalesforceConnector } from '../connectors/salesforce.connector';
import { ShopifyConnector } from '../connectors/shopify.connector';
import { JiraConnector } from '../connectors/jira.connector';
import { TwilioConnector } from '../connectors/twilio.connector';
import { MailchimpConnector } from '../connectors/mailchimp.connector';
import { QuickBooksConnector } from '../connectors/quickbooks.connector';
import * as crypto from 'crypto';
import { resolveValidated32ByteKey } from '../../../common/crypto/encryption-key.util';

@Injectable()
export class ConnectorRegistryService {
  private readonly logger = new Logger(ConnectorRegistryService.name);
  private readonly connectors = new Map<string, IIntegrationConnector>();

  constructor(
    private readonly hubspotConnector: HubSpotConnector,
    private readonly slackConnector: SlackConnector,
    private readonly googleWorkspaceConnector: GoogleWorkspaceConnector,
    private readonly genericWebhookConnector: GenericWebhookConnector,
    private readonly salesforceConnector: SalesforceConnector,
    private readonly shopifyConnector: ShopifyConnector,
    private readonly jiraConnector: JiraConnector,
    private readonly twilioConnector: TwilioConnector,
    private readonly mailchimpConnector: MailchimpConnector,
    private readonly quickbooksConnector: QuickBooksConnector,
  ) {
    this.register(this.hubspotConnector);
    this.register(this.slackConnector);
    this.register(this.googleWorkspaceConnector);
    this.register(this.genericWebhookConnector);
    this.register(this.salesforceConnector);
    this.register(this.shopifyConnector);
    this.register(this.jiraConnector);
    this.register(this.twilioConnector);
    this.register(this.mailchimpConnector);
    this.register(this.quickbooksConnector);
  }

  private register(connector: IIntegrationConnector) {
    this.connectors.set(connector.providerKey, connector);
    this.logger.log(`Registered integration connector: ${connector.providerKey}`);
  }

  getConnector(providerKey: string): IIntegrationConnector {
    const connector = this.connectors.get(providerKey);
    if (!connector) {
      throw new NotFoundException(`No connector registered for provider: ${providerKey}`);
    }
    return connector;
  }

  hasConnector(providerKey: string): boolean {
    return this.connectors.has(providerKey);
  }

  private resolveKey(): Buffer {
    return resolveValidated32ByteKey(
      'CONNECTOR_ENCRYPTION_KEY',
      process.env.CONNECTOR_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY,
    );
  }

  /**
   * Encrypts integration credentials before saving to the database.
   */
  encryptCredentials(credentials: Record<string, any>): string {
    const key = this.resolveKey();
    const json = JSON.stringify(credentials);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    let encrypted = cipher.update(json, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  }

  /**
   * Decrypts integration credentials for active connector execution.
   */
  decryptCredentials(encryptedPayload: string): Record<string, any> {
    const parts = encryptedPayload.split(':');
    if (parts.length !== 3) return {};
    const key = this.resolveKey();
    try {
      const [ivHex, authTagHex, encrypted] = parts;
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return JSON.parse(decrypted);
    } catch {
      return {};
    }
  }
}
