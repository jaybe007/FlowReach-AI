import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OAuthServerService } from '../services/oauth-server.service';
import {
  OAuthAuthorizeDto,
  OAuthTokenDto,
  OAuthRevokeDto,
} from '../dto/integrations.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

@Controller('oauth')
export class OAuthServerController {
  constructor(private readonly oauthService: OAuthServerService) {}

  /**
   * Generates authorization code for an authenticated user.
   */
  @Post('authorize')
  @UseGuards(JwtAuthGuard)
  async authorize(@Req() req: any, @Body() dto: OAuthAuthorizeDto) {
    const result = await this.oauthService.authorize(req.user.id, dto);
    return {
      success: true,
      data: result,
    };
  }

  /**
   * Public token issuance and exchange endpoint.
   */
  @Post('token')
  @HttpCode(HttpStatus.OK)
  async token(@Body() dto: OAuthTokenDto) {
    return this.oauthService.exchangeToken(dto);
  }

  /**
   * Revokes an existing token.
   */
  @Post('revoke')
  @HttpCode(HttpStatus.OK)
  async revoke(@Body() dto: OAuthRevokeDto) {
    return this.oauthService.revokeToken(dto);
  }

  /**
   * Token introspection endpoint.
   */
  @Post('introspect')
  @HttpCode(HttpStatus.OK)
  async introspect(@Body('token') token: string) {
    return this.oauthService.introspectToken(token);
  }
}
