import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { TelegramCryptoService } from './telegram-crypto.service';
import { ConfirmTelegramLinkDto } from '../dto/telegram.dto';

@Injectable()
export class TelegramAuthService {
  private readonly logger = new Logger(TelegramAuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: TelegramCryptoService,
    private readonly configService: ConfigService,
  ) {}

  async generateLinkingToken(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { memberships: { include: { organisation: true }, take: 1 } },
    });

    if (!user) {
      throw new NotFoundException(`User '${userId}' not found`);
    }

    // Invalidate any existing unused tokens for this user
    await this.prisma.telegramLinkingToken.updateMany({
      where: { userId, isConsumed: false },
      data: { isConsumed: true },
    });

    const token = this.cryptoService.generateLinkingToken();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5-minute strict TTL

    await this.prisma.telegramLinkingToken.create({
      data: {
        token,
        userId,
        expiresAt,
      },
    });

    const botUsername =
      this.configService.get<string>('TELEGRAM_BOT_USERNAME') || 'FlowReachAIBot';
    const deepLink = `https://t.me/${botUsername}?start=auth_${token}`;

    return {
      token,
      userId,
      expiresAt,
      deepLink,
    };
  }

  async confirmLink(dto: ConfirmTelegramLinkDto) {
    const linkingToken = await this.prisma.telegramLinkingToken.findFirst({
      where: {
        token: dto.token,
        isConsumed: false,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: {
          include: {
            memberships: {
              where: { organisation: { status: 'active' } },
              include: { organisation: true },
            },
          },
        },
      },
    });

    if (!linkingToken || !linkingToken.user) {
      throw new BadRequestException('Invalid or expired Telegram linking token');
    }

    const user = linkingToken.user;
    if (user.memberships.length === 0) {
      throw new BadRequestException('User does not belong to any active organisation');
    }

    const defaultOrg = user.memberships[0].organisation;

    // 1. Consume token
    await this.prisma.telegramLinkingToken.update({
      where: { id: linkingToken.id },
      data: { isConsumed: true, consumedAt: new Date() },
    });

    // 2. Upsert TelegramUserLink
    const link = await this.prisma.telegramUserLink.upsert({
      where: { telegramUserId: dto.telegramUserId },
      create: {
        telegramUserId: dto.telegramUserId,
        telegramUsername: dto.telegramUsername,
        telegramFirstName: dto.telegramFirstName,
        telegramLastName: dto.telegramLastName,
        userId: user.id,
        isVerified: true,
        linkedAt: new Date(),
        lastInteractionAt: new Date(),
      },
      update: {
        userId: user.id,
        telegramUsername: dto.telegramUsername,
        telegramFirstName: dto.telegramFirstName,
        telegramLastName: dto.telegramLastName,
        isVerified: true,
        lastInteractionAt: new Date(),
      },
    });

    // 3. Upsert Active Organisation Context
    await this.prisma.telegramOrganisationContext.upsert({
      where: { telegramUserId: dto.telegramUserId },
      create: {
        telegramUserId: dto.telegramUserId,
        userId: user.id,
        activeOrganisationId: defaultOrg.id,
        lastSwitchedAt: new Date(),
      },
      update: {
        userId: user.id,
        activeOrganisationId: defaultOrg.id,
        lastSwitchedAt: new Date(),
      },
    });

    this.logger.log(
      `Linked Telegram user ${dto.telegramUserId} to FlowReach user ${user.id} (${user.email}) under org ${defaultOrg.name}`,
    );

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      activeOrganisation: {
        id: defaultOrg.id,
        name: defaultOrg.name,
        slug: defaultOrg.slug,
      },
      linkId: link.id,
    };
  }

  async getLinkedContext(telegramUserId: string) {
    const link = await this.prisma.telegramUserLink.findUnique({
      where: { telegramUserId },
      include: {
        user: {
          include: {
            memberships: {
              where: { organisation: { status: 'active' } },
              include: { organisation: true },
            },
          },
        },
      },
    });

    if (!link || !link.user) {
      return null;
    }

    const orgContext = await this.prisma.telegramOrganisationContext.findUnique({
      where: { telegramUserId },
      include: { activeOrganisation: true },
    });

    const activeOrg =
      orgContext?.activeOrganisation || link.user.memberships[0]?.organisation;

    if (!activeOrg) {
      return null;
    }

    // Verify membership in active org
    const member = link.user.memberships.find(
      (m) => m.organisationId === activeOrg.id,
    );

    if (!member) {
      // Re-assign to first available valid membership
      const validOrg = link.user.memberships[0]?.organisation;
      if (!validOrg) return null;

      await this.prisma.telegramOrganisationContext.upsert({
        where: { telegramUserId },
        create: {
          telegramUserId,
          userId: link.user.id,
          activeOrganisationId: validOrg.id,
        },
        update: {
          activeOrganisationId: validOrg.id,
        },
      });

      return {
        user: link.user,
        organisation: validOrg,
        link,
      };
    }

    return {
      user: link.user,
      organisation: activeOrg,
      link,
    };
  }

  async switchActiveOrganisation(telegramUserId: string, targetOrganisationId: string) {
    const context = await this.getLinkedContext(telegramUserId);
    if (!context) {
      throw new BadRequestException('Telegram account is not linked to FlowReach AI');
    }

    const membership = context.user.memberships.find(
      (m) => m.organisationId === targetOrganisationId,
    );

    if (!membership) {
      throw new BadRequestException('User does not belong to the requested organisation');
    }

    await this.prisma.telegramOrganisationContext.upsert({
      where: { telegramUserId },
      create: {
        telegramUserId,
        userId: context.user.id,
        activeOrganisationId: targetOrganisationId,
        lastSwitchedAt: new Date(),
      },
      update: {
        activeOrganisationId: targetOrganisationId,
        lastSwitchedAt: new Date(),
      },
    });

    return {
      success: true,
      switchedOrganisation: {
        id: membership.organisation.id,
        name: membership.organisation.name,
        slug: membership.organisation.slug,
      },
    };
  }

  async unlinkAccount(telegramUserId: string) {
    await this.prisma.$transaction([
      this.prisma.telegramOrganisationContext.deleteMany({
        where: { telegramUserId },
      }),
      this.prisma.telegramConversationState.deleteMany({
        where: { telegramUserId },
      }),
      this.prisma.telegramUserLink.deleteMany({
        where: { telegramUserId },
      }),
    ]);

    return { success: true, message: 'Telegram account unlinked successfully' };
  }
}
