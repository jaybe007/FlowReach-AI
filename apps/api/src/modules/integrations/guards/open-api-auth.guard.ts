import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiKeyService } from '../services/api-key.service';
import { OAuthServerService } from '../services/oauth-server.service';

@Injectable()
export class OpenApiAuthGuard implements CanActivate {
  constructor(
    private readonly apiKeyService: ApiKeyService,
    private readonly oauthServerService: OAuthServerService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Check Authorization header or X-API-Key header
    let token: string | undefined;

    const authHeader = request.headers['authorization'];
    if (authHeader && typeof authHeader === 'string') {
      const parts = authHeader.split(' ');
      if (parts.length === 2 && (parts[0] === 'Bearer' || parts[0] === 'ApiKey')) {
        token = parts[1];
      }
    }

    if (!token && request.headers['x-api-key'] && typeof request.headers['x-api-key'] === 'string') {
      token = request.headers['x-api-key'];
    }

    if (!token) {
      throw new UnauthorizedException(
        'Missing authentication. Provide Bearer token or X-API-Key header.',
      );
    }

    const ip =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      request.ip ||
      request.socket?.remoteAddress;

    if (token.startsWith('fr_live_')) {
      const keyInfo = await this.apiKeyService.validateApiKey(token, ip);
      request.tenantId = keyInfo.organisationId;
      request.scopes = keyInfo.scopes;
      request.apiKeyId = keyInfo.id;
      request.authMechanism = 'api_key';
      return true;
    } else if (token.startsWith('fr_tok_')) {
      const tokenInfo = await this.oauthServerService.validateAccessToken(token);
      request.tenantId = tokenInfo.organisationId;
      request.scopes = tokenInfo.scopes;
      request.oauthClientId = tokenInfo.clientId;
      request.userId = tokenInfo.userId;
      request.authMechanism = 'oauth2';
      return true;
    } else {
      throw new UnauthorizedException('Unrecognized token format. Expected fr_live_ or fr_tok_ prefix.');
    }
  }
}
