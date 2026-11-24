import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import * as crypto from 'crypto';
import {
  RegisterOAuthClientDto,
  OAuthAuthorizeDto,
  OAuthTokenDto,
  OAuthRevokeDto,
} from '../dto/integrations.dto';
import { OAuthClientType } from '@flowreach/shared';

interface IOAuthAuthCode {
  code: string;
  clientId: string;
  userId: string;
  organisationId: string;
  redirectUri: string;
  scopes: string[];
  codeChallenge?: string;
  codeChallengeMethod?: string;
  expiresAt: number;
}

@Injectable()
export class OAuthServerService {
  private readonly logger = new Logger(OAuthServerService.name);
  // Ephemeral in-memory store for 10-minute authorization codes
  private readonly authCodes = new Map<string, IOAuthAuthCode>();

  constructor(private readonly prisma: PrismaService) {}

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Registers a new OAuth 2.0 Client Application.
   */
  async registerClient(organisationId: string, userId: string, dto: RegisterOAuthClientDto) {
    const clientId = `fr_app_${crypto.randomBytes(12).toString('hex')}`;
    const rawSecret = `fr_sec_${crypto.randomBytes(24).toString('hex')}`;
    const clientSecretPrefix = rawSecret.substring(0, 14);
    const clientSecretHash = this.hashToken(rawSecret);

    const client = await this.prisma.integrationOAuthClient.create({
      data: {
        organisationId,
        createdById: userId,
        clientName: dto.clientName,
        clientId,
        clientSecretHash,
        clientSecretPrefix,
        redirectUris: dto.redirectUris,
        allowedScopes: dto.allowedScopes,
        grantTypes: dto.grantTypes || ['authorization_code', 'client_credentials', 'refresh_token'],
        clientType: dto.clientType || OAuthClientType.CONFIDENTIAL,
      },
    });

    this.logger.log(`Registered OAuth2 application ${client.clientName} (${clientId})`);

    return {
      client: {
        id: client.id,
        clientId: client.clientId,
        clientName: client.clientName,
        clientSecretPrefix: client.clientSecretPrefix,
        redirectUris: client.redirectUris,
        allowedScopes: client.allowedScopes,
        grantTypes: client.grantTypes,
        createdAt: client.createdAt,
      },
      clientSecret: rawSecret, // Returned ONLY once!
    };
  }

  /**
   * Lists registered OAuth 2.0 clients for an organisation.
   */
  async listClients(organisationId: string) {
    return this.prisma.integrationOAuthClient.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        clientId: true,
        clientName: true,
        clientSecretPrefix: true,
        redirectUris: true,
        allowedScopes: true,
        grantTypes: true,
        clientType: true,
        isApproved: true,
        createdAt: true,
      },
    });
  }

  /**
   * Processes an OAuth 2.0 Authorization Request (`/oauth/authorize`).
   * Issues a short-lived (10-minute) single-use authorization code.
   */
  async authorize(userId: string, dto: OAuthAuthorizeDto) {
    const client = await this.prisma.integrationOAuthClient.findUnique({
      where: { clientId: dto.clientId },
    });

    if (!client || !client.isApproved) {
      throw new BadRequestException('Invalid or unapproved OAuth client.');
    }

    const redirectUris = (client.redirectUris as string[]) || [];
    if (!redirectUris.includes(dto.redirectUri)) {
      throw new BadRequestException('Mismatched or unregistered redirect_uri.');
    }

    const requestedScopes = dto.scope.split(' ').filter(Boolean);
    const allowedScopes = (client.allowedScopes as string[]) || [];
    const validScopes = requestedScopes.filter((s) => allowedScopes.includes(s));

    if (validScopes.length === 0) {
      throw new BadRequestException('No valid scopes requested.');
    }

    // Generate 32-character authorization code
    const code = `fr_code_${crypto.randomBytes(16).toString('hex')}`;
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    this.authCodes.set(code, {
      code,
      clientId: client.clientId,
      userId,
      organisationId: client.organisationId,
      redirectUri: dto.redirectUri,
      scopes: validScopes,
      codeChallenge: dto.codeChallenge,
      codeChallengeMethod: dto.codeChallengeMethod || 'S256',
      expiresAt,
    });

    const redirectUrl = new URL(dto.redirectUri);
    redirectUrl.searchParams.set('code', code);
    if (dto.state) {
      redirectUrl.searchParams.set('state', dto.state);
    }

    return {
      code,
      redirectUrl: redirectUrl.toString(),
    };
  }

  /**
   * Token exchange endpoint (`/oauth/token`).
   * Handles `authorization_code`, `client_credentials`, and `refresh_token`.
   */
  async exchangeToken(dto: OAuthTokenDto) {
    if (dto.grantType === 'authorization_code') {
      return this.handleAuthorizationCodeGrant(dto);
    } else if (dto.grantType === 'client_credentials') {
      return this.handleClientCredentialsGrant(dto);
    } else if (dto.grantType === 'refresh_token') {
      return this.handleRefreshTokenGrant(dto);
    } else {
      throw new BadRequestException(`Unsupported grant_type: ${dto.grantType}`);
    }
  }

  private async handleAuthorizationCodeGrant(dto: OAuthTokenDto) {
    if (!dto.code || !dto.redirectUri || !dto.clientId) {
      throw new BadRequestException('Missing required authorization_code parameters.');
    }

    const authCode = this.authCodes.get(dto.code);
    if (!authCode) {
      throw new BadRequestException('Invalid or expired authorization code.');
    }

    // Single-use: delete immediately
    this.authCodes.delete(dto.code);

    if (Date.now() > authCode.expiresAt) {
      throw new BadRequestException('Authorization code has expired.');
    }

    if (authCode.clientId !== dto.clientId || authCode.redirectUri !== dto.redirectUri) {
      throw new BadRequestException('Client ID or redirect URI mismatch.');
    }

    // PKCE verification if challenge was provided
    if (authCode.codeChallenge) {
      if (!dto.codeVerifier) {
        throw new BadRequestException('Missing code_verifier for PKCE flow.');
      }
      const computedChallenge = crypto
        .createHash('sha256')
        .update(dto.codeVerifier)
        .digest('base64url');

      if (computedChallenge !== authCode.codeChallenge) {
        throw new BadRequestException('PKCE verification failed: invalid code_verifier.');
      }
    }

    return this.issueTokenPair(
      authCode.clientId,
      authCode.organisationId,
      authCode.userId,
      authCode.scopes,
    );
  }

  private async handleClientCredentialsGrant(dto: OAuthTokenDto) {
    if (!dto.clientId || !dto.clientSecret) {
      throw new BadRequestException('Missing client_id or client_secret.');
    }

    const client = await this.prisma.integrationOAuthClient.findUnique({
      where: { clientId: dto.clientId },
    });

    if (!client || !client.isApproved) {
      throw new UnauthorizedException('Invalid client credentials.');
    }

    const secretHash = this.hashToken(dto.clientSecret);
    if (secretHash !== client.clientSecretHash) {
      throw new UnauthorizedException('Invalid client credentials.');
    }

    const allowedScopes = (client.allowedScopes as string[]) || [];
    const requestedScopes = dto.scope ? dto.scope.split(' ').filter(Boolean) : allowedScopes;
    const finalScopes = requestedScopes.filter((s) => allowedScopes.includes(s));

    return this.issueTokenPair(client.clientId, client.organisationId, null, finalScopes);
  }

  private async handleRefreshTokenGrant(dto: OAuthTokenDto) {
    if (!dto.refreshToken) {
      throw new BadRequestException('Missing refresh_token.');
    }

    const refreshHash = this.hashToken(dto.refreshToken);

    const tokenRecord = await this.prisma.integrationOAuthToken.findUnique({
      where: { refreshTokenHash: refreshHash },
      include: { client: true },
    });

    if (!tokenRecord || tokenRecord.isRevoked) {
      throw new UnauthorizedException('Invalid or revoked refresh token.');
    }

    if (tokenRecord.refreshExpiresAt && new Date() > tokenRecord.refreshExpiresAt) {
      throw new UnauthorizedException('Refresh token has expired.');
    }

    // Revoke old token pair (token rotation)
    await this.prisma.integrationOAuthToken.update({
      where: { id: tokenRecord.id },
      data: { isRevoked: true },
    });

    return this.issueTokenPair(
      tokenRecord.clientId,
      tokenRecord.organisationId,
      tokenRecord.userId,
      tokenRecord.scopes as string[],
    );
  }

  private async issueTokenPair(
    clientId: string,
    organisationId: string,
    userId: string | null,
    scopes: string[],
  ) {
    const rawAccessToken = `fr_tok_${crypto.randomBytes(24).toString('hex')}`;
    const rawRefreshToken = `fr_ref_${crypto.randomBytes(32).toString('hex')}`;

    const accessTokenHash = this.hashToken(rawAccessToken);
    const refreshTokenHash = this.hashToken(rawRefreshToken);

    const expiresInSeconds = 3600; // 1 hour
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
    const refreshExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await this.prisma.integrationOAuthToken.create({
      data: {
        clientId,
        organisationId,
        userId,
        accessTokenHash,
        refreshTokenHash,
        scopes,
        expiresAt,
        refreshExpiresAt,
      },
    });

    return {
      access_token: rawAccessToken,
      token_type: 'Bearer',
      expires_in: expiresInSeconds,
      refresh_token: rawRefreshToken,
      scope: scopes.join(' '),
    };
  }

  /**
   * Validates an incoming OAuth 2.0 Bearer access token string.
   */
  async validateAccessToken(rawToken: string) {
    if (!rawToken.startsWith('fr_tok_')) {
      throw new UnauthorizedException('Invalid OAuth token format.');
    }

    const tokenHash = this.hashToken(rawToken);

    const tokenRecord = await this.prisma.integrationOAuthToken.findUnique({
      where: { accessTokenHash: tokenHash },
    });

    if (!tokenRecord || tokenRecord.isRevoked) {
      throw new UnauthorizedException('OAuth access token is invalid or has been revoked.');
    }

    if (new Date() > tokenRecord.expiresAt) {
      throw new UnauthorizedException('OAuth access token has expired.');
    }

    return {
      tokenId: tokenRecord.id,
      clientId: tokenRecord.clientId,
      organisationId: tokenRecord.organisationId,
      userId: tokenRecord.userId,
      scopes: tokenRecord.scopes as string[],
    };
  }

  /**
   * Revokes an access or refresh token (`/oauth/revoke`).
   */
  async revokeToken(dto: OAuthRevokeDto) {
    const tokenHash = this.hashToken(dto.token);

    await this.prisma.integrationOAuthToken.updateMany({
      where: {
        OR: [{ accessTokenHash: tokenHash }, { refreshTokenHash: tokenHash }],
      },
      data: { isRevoked: true },
    });

    return { success: true, message: 'Token revoked successfully.' };
  }

  /**
   * Introspects an active token (`/oauth/introspect`).
   */
  async introspectToken(rawToken: string) {
    try {
      const token = await this.validateAccessToken(rawToken);
      return {
        active: true,
        scope: token.scopes.join(' '),
        client_id: token.clientId,
        sub: token.userId || token.organisationId,
        organisation_id: token.organisationId,
      };
    } catch {
      return { active: false };
    }
  }
}
