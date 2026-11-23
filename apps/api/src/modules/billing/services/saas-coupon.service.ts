import {
  Injectable,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateCouponDto, ApplyCouponDto } from '../dto/billing.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SaasCouponService {
  constructor(private readonly prisma: PrismaService) {}

  async createCoupon(dto: CreateCouponDto) {
    const code = dto.code.toUpperCase();
    const existing = await this.prisma.saasCoupon.findUnique({
      where: { code },
    });

    if (existing) {
      throw new ConflictException(`Coupon code ${dto.code} already exists`);
    }

    return this.prisma.saasCoupon.create({
      data: {
        code,
        name: dto.name,
        discountType: dto.discountType,
        discountValue: new Prisma.Decimal(dto.discountValue),
        currency: (dto.currency || 'USD').toUpperCase(),
        duration: dto.duration || 'once',
        maxRedemptions: dto.maxRedemptions,
        validFrom: new Date(dto.validFrom),
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        applicablePlans: (dto.applicablePlanCodes || []) as any,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async validateAndApplyCoupon(dto: ApplyCouponDto, subtotal: number) {
    const coupon = await this.prisma.saasCoupon.findUnique({
      where: { code: dto.code.toUpperCase() },
    });

    if (!coupon || !coupon.isActive) {
      throw new BadRequestException(`Coupon code "${dto.code}" is invalid or inactive`);
    }

    const now = new Date();
    if (coupon.validFrom > now) {
      throw new BadRequestException(`Coupon "${dto.code}" is not yet active`);
    }

    if (coupon.validUntil && coupon.validUntil < now) {
      throw new BadRequestException(`Coupon "${dto.code}" has expired`);
    }

    if (coupon.maxRedemptions && coupon.timesRedeemed >= coupon.maxRedemptions) {
      throw new BadRequestException(`Coupon "${dto.code}" has reached its maximum redemptions`);
    }

    if (coupon.applicablePlans) {
      const planCodes = coupon.applicablePlans as string[];
      if (planCodes.length > 0) {
        const plan = await this.prisma.saasPlan.findUnique({ where: { id: dto.planId } });
        if (plan && !planCodes.map((c) => c.toLowerCase()).includes(plan.code.toLowerCase())) {
          throw new BadRequestException(
            `Coupon is only valid for plans: ${planCodes.join(', ')}`,
          );
        }
      }
    }

    let discountAmount = 0;
    if (coupon.discountType === 'percentage') {
      discountAmount = Number(((subtotal * Number(coupon.discountValue)) / 100).toFixed(2));
    } else {
      discountAmount = Math.min(Number(coupon.discountValue), subtotal);
    }

    return {
      couponId: coupon.id,
      code: coupon.code,
      name: coupon.name,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      discountAmount,
      finalSubtotal: Math.max(0, Number((subtotal - discountAmount).toFixed(2))),
    };
  }

  async recordRedemption(couponId: string, organisationId: string, discountApplied = 0) {
    await this.prisma.saasCouponRedemption.upsert({
      where: {
        couponId_organisationId: {
          couponId,
          organisationId,
        },
      },
      create: {
        couponId,
        organisationId,
        discountAmount: new Prisma.Decimal(discountApplied),
      },
      update: {
        discountAmount: new Prisma.Decimal(discountApplied),
      },
    });

    await this.prisma.saasCoupon.update({
      where: { id: couponId },
      data: { timesRedeemed: { increment: 1 } },
    });
  }

  async listCoupons() {
    return this.prisma.saasCoupon.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}
