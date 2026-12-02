// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7 (HARDENED IN 7.10): TAX CALCULATION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import * as crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxJurisdictionService } from './tax-jurisdiction.service';
import { TaxRateService } from './tax-rate.service';
import { TaxRuleService } from './tax-rule.service';
import { TaxExemptionService } from './tax-exemption.service';
import { TaxRegistrationService } from './tax-registration.service';
import { TaxAuditService } from './tax-audit.service';
import {
  TAX_CUSTOMER_TYPE,
  TAX_CALCULATION_SOURCE,
  TAX_AUDIT_ACTION,
  toMinorUnits,
  toDecimalUnits,
  parseTaxRatePercentageToScaled,
  multiplyMinorUnitsByQuantity,
  calculateExclusiveTaxMinorUnits,
  extractInclusiveNetAndTaxMinorUnits,
  applyPartialExemptionMinorUnits,
  divideBigIntHalfUp,
  TAX_RATE_PERCENT_DIVISOR,
} from '@flowreach/shared';
import {
  TaxCalculationRequest,
  TaxCalculationResult,
  TaxCalculationLineResult,
} from '@flowreach/shared';

export function canonicalizeTaxJson(obj: any): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return '[' + obj.map(canonicalizeTaxJson).join(',') + ']';
  }
  const keys = Object.keys(obj).sort();
  const pairs = keys.map((key) => `${JSON.stringify(key)}:${canonicalizeTaxJson(obj[key])}`);
  return '{' + pairs.join(',') + '}';
}

@Injectable()
export class TaxCalculationService {
  private readonly logger = new Logger(TaxCalculationService.name);

  // Default seller entity configuration (Cloud Current International Limited)
  private readonly defaultSellerCountry = 'NG';

  constructor(
    private readonly prisma: PrismaService,
    private readonly jurisdictionService: TaxJurisdictionService,
    private readonly rateService: TaxRateService,
    private readonly ruleService: TaxRuleService,
    private readonly exemptionService: TaxExemptionService,
    private readonly registrationService: TaxRegistrationService,
    private readonly auditService: TaxAuditService,
  ) {}

  /**
   * Calculates dynamic, deterministic, reproducible taxes strictly via string-parsed
   * integer minor-unit BigInt arithmetic (ZERO floating-point math).
   * Supports:
   *  - Tax-exclusive, tax-inclusive, and mixed per-item inclusive/exclusive pricing
   *  - Per-line tax categories (different rates per item, zero-rated, exempt items)
   *  - Single, independent non-compound multiple taxes, and compound sequential taxes
   *  - Pre-tax and post-tax discounts
   *  - Effective-date rate resolution, idempotency deduplication, and SHA-256 signing
   */
  async calculateTax(
    request: TaxCalculationRequest,
    options?: { persist?: boolean; actorId?: string },
  ): Promise<TaxCalculationResult> {
    const shouldPersist = options?.persist ?? true;
    const currency = (request.currency || 'USD').toUpperCase();
    const customerCountry = request.customerCountryCode.toUpperCase();
    const customerType = request.customerType || TAX_CUSTOMER_TYPE.BUSINESS_B2B;
    const defaultTaxInclusive = request.isTaxInclusive ?? false;
    const discountAfterTax = request.discountAfterTax ?? false;
    const effectiveDate = request.transactionDate ? new Date(request.transactionDate) : new Date();
    const effectiveSourceId = request.idempotencyKey || request.sourceId || null;

    // 0. Idempotency guard: prevent duplicate persisted tax calculations during retries
    if (shouldPersist && request.idempotencyKey && this.prisma.taxCalculation?.findFirst) {
      const existingCalc = await this.prisma.taxCalculation.findFirst({
        where: {
          organisationId: request.organisationId,
          sourceType: request.sourceType || TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          sourceId: request.idempotencyKey,
        },
        include: { lines: true, jurisdiction: true },
      });

      if (existingCalc) {
        return {
          calculationId: existingCalc.id,
          currency: existingCalc.currency,
          subtotalMinorUnits: existingCalc.subtotalMinorUnits,
          subtotalDecimal: Number(existingCalc.subtotalDecimal),
          discountMinorUnits: existingCalc.discountMinorUnits,
          discountDecimal: toDecimalUnits(existingCalc.discountMinorUnits, existingCalc.currency),
          taxableBaseMinorUnits: existingCalc.taxableBaseMinorUnits,
          taxableBaseDecimal: toDecimalUnits(existingCalc.taxableBaseMinorUnits, existingCalc.currency),
          taxMinorUnits: existingCalc.taxMinorUnits,
          taxDecimal: Number(existingCalc.taxDecimal),
          totalMinorUnits: existingCalc.totalMinorUnits,
          totalDecimal: Number(existingCalc.totalDecimal),
          isTaxInclusive: existingCalc.isTaxInclusive,
          jurisdictionCode: existingCalc.jurisdiction?.code,
          applicableRuleName: (existingCalc.calculationSnapshot as any)?.applicableRuleName || undefined,
          lines: (existingCalc.lines || []).map((l: any) => ({
            itemId: l.invoiceItemId || undefined,
            description: (l.metadata as any)?.description || l.taxRateCode || 'Line item',
            taxCategoryId: l.taxCategoryId || undefined,
            taxRateId: l.taxRateId || undefined,
            taxRateCode: l.taxRateCode || undefined,
            taxRatePercentage: Number(l.taxRatePercentage),
            taxableBaseMinorUnits: l.taxableBaseMinorUnits,
            taxableBaseDecimal: Number(l.taxableBaseDecimal),
            taxMinorUnits: l.taxMinorUnits,
            taxDecimal: Number(l.taxDecimal),
            isExempt: l.isExempt,
            isReverseCharge: l.isReverseCharge,
          })),
          snapshotHash: existingCalc.snapshotHash,
        };
      }
    }

    // 1. Resolve customer tax verification status strictly from VERIFIED tax registrations.
    // Never assume an unverified customer-supplied tax ID is valid.
    let hasVerifiedTaxId = false;
    let customerTaxId = request.customerTaxId?.trim();

    const verifiedReg = await this.registrationService.getVerifiedRegistration(
      request.organisationId,
      customerCountry,
    );
    if (verifiedReg) {
      hasVerifiedTaxId = true;
      customerTaxId = verifiedReg.taxIdNumber;
    }

    // 2. Resolve applicable jurisdiction (State/Province takes precedence over Country)
    const jurisdiction = await this.jurisdictionService.findApplicableJurisdiction(
      customerCountry,
      request.customerStateOrProvince,
    );

    // 3. Check for approved customer exemption valid on effectiveDate
    let isCustomerFullyExempt = false;
    let exemptionReason: string | undefined = undefined;
    let exemptionPercentageStr = '0';
    let hasPartialExemption = false;

    if (jurisdiction) {
      const exemption = await this.exemptionService.getActiveExemption(
        request.organisationId,
        jurisdiction.id,
        effectiveDate,
      );
      if (exemption) {
        exemptionPercentageStr = exemption.exemptionPercentage.toString();
        const scaledEx = parseTaxRatePercentageToScaled(exemptionPercentageStr);
        if (scaledEx >= TAX_RATE_PERCENT_DIVISOR) {
          isCustomerFullyExempt = true;
          exemptionReason = exemption.reason;
        } else if (scaledEx > BigInt(0)) {
          hasPartialExemption = true;
          exemptionReason = exemption.reason;
        }
      }
    }

    // 4. Resolve baseline rule & default effective rates for jurisdiction
    let isReverseCharge = false;
    let reverseChargeNote: string | undefined = undefined;
    let applicableRuleName: string | undefined = undefined;
    let ruleAssignedRates: any[] = [];
    const rateCacheByCategory = new Map<string, any[]>();

    if (!isCustomerFullyExempt && jurisdiction) {
      const ruleResult = await this.ruleService.evaluateTaxRule({
        sellerCountryCode: this.defaultSellerCountry,
        customerCountryCode: customerCountry,
        customerStateOrProvince: request.customerStateOrProvince,
        customerType,
        hasVerifiedTaxId,
        jurisdictionId: jurisdiction.id,
      });

      if (ruleResult) {
        applicableRuleName = ruleResult.ruleName;
        if (ruleResult.isReverseCharge) {
          isReverseCharge = true;
          reverseChargeNote = ruleResult.reverseChargeNote;
        } else if (ruleResult.taxRateId) {
          const ruleRate = await this.rateService.getRateById(ruleResult.taxRateId);
          if (ruleRate) {
            ruleAssignedRates = [ruleRate];
          }
        }
      }
    }

    const resolveLineRates = async (categoryId?: string): Promise<any[]> => {
      if (isCustomerFullyExempt || isReverseCharge || !jurisdiction) return [];

      // If line specifies a distinct taxCategoryId, resolve effective rates for that category first
      if (categoryId) {
        const cacheKey = `cat:${categoryId}`;
        if (!rateCacheByCategory.has(cacheKey)) {
          const catRates = await this.rateService.getEffectiveRates(
            jurisdiction.id,
            effectiveDate,
            categoryId,
          );
          rateCacheByCategory.set(cacheKey, catRates || []);
        }
        const resolved = rateCacheByCategory.get(cacheKey)!;
        if (resolved.length > 0) return resolved;
      }

      if (ruleAssignedRates.length > 0) return ruleAssignedRates;

      const defaultKey = 'default';
      if (!rateCacheByCategory.has(defaultKey)) {
        const defaultRates = await this.rateService.getEffectiveRates(
          jurisdiction.id,
          effectiveDate,
        );
        rateCacheByCategory.set(defaultKey, defaultRates || []);
      }
      return rateCacheByCategory.get(defaultKey)!;
    };

    // 5. Line-by-line deterministic zero-float BigInt calculation
    let totalSubtotalMinor = BigInt(0);
    let totalDiscountMinor = BigInt(0);
    let totalTaxableBaseMinor = BigInt(0);
    let totalTaxMinor = BigInt(0);
    let finalTotalMinor = BigInt(0);

    const lineResults: TaxCalculationLineResult[] = [];
    const dbLineInserts: any[] = [];

    for (const line of request.lines) {
      const lineIsTaxInclusive = line.isTaxInclusive ?? defaultTaxInclusive;

      let unitPriceMinor: bigint;
      if (line.unitPriceMinorUnits !== undefined) {
        unitPriceMinor = BigInt(line.unitPriceMinorUnits.toString());
      } else {
        unitPriceMinor = toMinorUnits(line.unitPriceDecimal, currency);
      }

      let lineAmountMinor: bigint;
      if (line.amountMinorUnits !== undefined) {
        lineAmountMinor = BigInt(line.amountMinorUnits.toString());
      } else {
        // Pure string-parsed BigInt quantity multiplication (zero float arithmetic)
        lineAmountMinor = multiplyMinorUnitsByQuantity(unitPriceMinor, line.quantity ?? 1);
      }

      let discountMinor = BigInt(0);
      if (line.discountMinorUnits !== undefined) {
        discountMinor = BigInt(line.discountMinorUnits.toString());
      }

      const lineAfterDiscountMinor =
        lineAmountMinor > discountMinor ? lineAmountMinor - discountMinor : BigInt(0);

      // Discounts before tax reduce taxable base; discounts after tax do not.
      const preTaxBaseMinor = discountAfterTax ? lineAmountMinor : lineAfterDiscountMinor;

      totalSubtotalMinor += lineAmountMinor;
      totalDiscountMinor += discountMinor;

      const isExemptCategory =
        line.taxCategoryId === 'EXEMPT_SUPPLIES' || line.itemType === 'EXEMPT';

      // Case 1: Customer-level or item-level full exemption
      if (isCustomerFullyExempt || isExemptCategory) {
        totalTaxableBaseMinor += preTaxBaseMinor;
        finalTotalMinor += lineAfterDiscountMinor;

        lineResults.push({
          itemId: line.itemId,
          description: line.description,
          taxCategoryId: line.taxCategoryId,
          taxRateCode: 'EXEMPT',
          taxRatePercentage: 0,
          taxableBaseMinorUnits: preTaxBaseMinor,
          taxableBaseDecimal: toDecimalUnits(preTaxBaseMinor, currency),
          taxMinorUnits: BigInt(0),
          taxDecimal: 0,
          isExempt: true,
          isReverseCharge: false,
        });
        dbLineInserts.push({
          invoiceItemId: line.itemId || null,
          taxCategoryId: line.taxCategoryId || null,
          taxRateId: null,
          taxRateCode: 'EXEMPT',
          taxRatePercentage: new Prisma.Decimal(0),
          taxableBaseMinorUnits: preTaxBaseMinor,
          taxMinorUnits: BigInt(0),
          taxableBaseDecimal: new Prisma.Decimal(toDecimalUnits(preTaxBaseMinor, currency)),
          taxDecimal: new Prisma.Decimal(0),
          isExempt: true,
          isReverseCharge: false,
          metadata: {
            description: line.description,
            exemptionReason: exemptionReason || 'Item tax category exempt',
            isTaxInclusive: lineIsTaxInclusive,
          },
        });
        continue;
      }

      // Case 2: Verified Cross-Border B2B Reverse Charge
      if (isReverseCharge) {
        totalTaxableBaseMinor += preTaxBaseMinor;
        finalTotalMinor += lineAfterDiscountMinor;

        lineResults.push({
          itemId: line.itemId,
          description: line.description,
          taxCategoryId: line.taxCategoryId,
          taxRateCode: 'REVERSE_CHARGE',
          taxRatePercentage: 0,
          taxableBaseMinorUnits: preTaxBaseMinor,
          taxableBaseDecimal: toDecimalUnits(preTaxBaseMinor, currency),
          taxMinorUnits: BigInt(0),
          taxDecimal: 0,
          isExempt: false,
          isReverseCharge: true,
        });
        dbLineInserts.push({
          invoiceItemId: line.itemId || null,
          taxCategoryId: line.taxCategoryId || null,
          taxRateId: null,
          taxRateCode: 'REVERSE_CHARGE',
          taxRatePercentage: new Prisma.Decimal(0),
          taxableBaseMinorUnits: preTaxBaseMinor,
          taxMinorUnits: BigInt(0),
          taxableBaseDecimal: new Prisma.Decimal(toDecimalUnits(preTaxBaseMinor, currency)),
          taxDecimal: new Prisma.Decimal(0),
          isExempt: false,
          isReverseCharge: true,
          metadata: { description: line.description, reverseChargeNote, isTaxInclusive: lineIsTaxInclusive },
        });
        continue;
      }

      // Resolve effective rates for this specific line item
      const lineRates = await resolveLineRates(line.taxCategoryId);

      // Case 3: No active rate configured for jurisdiction/category
      if (lineRates.length === 0) {
        totalTaxableBaseMinor += preTaxBaseMinor;
        finalTotalMinor += lineAfterDiscountMinor;

        lineResults.push({
          itemId: line.itemId,
          description: line.description,
          taxCategoryId: line.taxCategoryId,
          taxRateCode: 'NO_RATE',
          taxRatePercentage: 0,
          taxableBaseMinorUnits: preTaxBaseMinor,
          taxableBaseDecimal: toDecimalUnits(preTaxBaseMinor, currency),
          taxMinorUnits: BigInt(0),
          taxDecimal: 0,
          isExempt: false,
          isReverseCharge: false,
        });
        dbLineInserts.push({
          invoiceItemId: line.itemId || null,
          taxCategoryId: line.taxCategoryId || null,
          taxRateId: null,
          taxRateCode: 'NO_RATE',
          taxRatePercentage: new Prisma.Decimal(0),
          taxableBaseMinorUnits: preTaxBaseMinor,
          taxMinorUnits: BigInt(0),
          taxableBaseDecimal: new Prisma.Decimal(toDecimalUnits(preTaxBaseMinor, currency)),
          taxDecimal: new Prisma.Decimal(0),
          isExempt: false,
          isReverseCharge: false,
          metadata: { description: line.description, requiresAdminConfiguration: true },
        });
        continue;
      }

      // Case 4: Active rate(s) — supports single, independent non-compound, and compound tax
      let lineTotalTaxMinor = BigInt(0);
      let finalLineNetBaseMinor = preTaxBaseMinor;

      // Sort deterministically: non-compound first, then ascending compoundPriority, then code
      const orderedRates = [...lineRates].sort((a, b) => {
        if (Boolean(a.isCompound) !== Boolean(b.isCompound)) {
          return a.isCompound ? 1 : -1;
        }
        const prioDiff = (a.compoundPriority ?? 1) - (b.compoundPriority ?? 1);
        if (prioDiff !== 0) return prioDiff;
        return String(a.code || '').localeCompare(String(b.code || ''));
      });

      if (lineIsTaxInclusive) {
        // Tax-inclusive extraction using deterministic BigInt arithmetic.
        // Supports single, non-compound multiple, and compound inclusive rates:
        // Effective combined factor:
        //   non-compound: sum(rate_i)
        //   compound: (1 + r1) * (1 + r2) - 1
        let cumulativeMultiplierNumerator = TAX_RATE_PERCENT_DIVISOR; // represents 1.00000000
        let nonCompoundSumScaled = BigInt(0);
        const hasCompound = orderedRates.some((r, idx) => Boolean(r.isCompound) && idx > 0);

        if (!hasCompound) {
          for (const r of orderedRates) {
            nonCompoundSumScaled += parseTaxRatePercentageToScaled(r.ratePercentage.toString());
          }
          const { netBaseMinorUnits, taxMinorUnits: rawExtractedTax } =
            extractInclusiveNetAndTaxMinorUnits(preTaxBaseMinor, nonCompoundSumScaled);

          finalLineNetBaseMinor = netBaseMinorUnits;
          const adjustedTaxTotal = hasPartialExemption
            ? applyPartialExemptionMinorUnits(rawExtractedTax, exemptionPercentageStr)
            : rawExtractedTax;

          let remainingTax = adjustedTaxTotal;
          for (let rIdx = 0; rIdx < orderedRates.length; rIdx++) {
            const rate = orderedRates[rIdx];
            const rateStr = rate.ratePercentage.toString();
            const rateScaled = parseTaxRatePercentageToScaled(rateStr);
            const componentTax =
              rIdx === orderedRates.length - 1
                ? remainingTax
                : nonCompoundSumScaled > BigInt(0)
                  ? divideBigIntHalfUp(adjustedTaxTotal * rateScaled, nonCompoundSumScaled)
                  : BigInt(0);
            remainingTax -= componentTax;
            lineTotalTaxMinor += componentTax;

            dbLineInserts.push({
              invoiceItemId: line.itemId || null,
              taxCategoryId: line.taxCategoryId || null,
              taxRateId: rate.id || null,
              taxRateCode: rate.code || null,
              taxRatePercentage: new Prisma.Decimal(rateStr),
              taxableBaseMinorUnits: finalLineNetBaseMinor,
              taxMinorUnits: componentTax,
              taxableBaseDecimal: new Prisma.Decimal(toDecimalUnits(finalLineNetBaseMinor, currency)),
              taxDecimal: new Prisma.Decimal(toDecimalUnits(componentTax, currency)),
              isCompound: Boolean(rate.isCompound),
              compoundOrder: rate.compoundPriority ?? rIdx + 1,
              isExempt: false,
              isReverseCharge: false,
              metadata: {
                description: line.description,
                rateVersion: rate.versionNumber ?? 1,
                isTaxInclusive: true,
              },
            });
          }
        } else {
          // Compound inclusive: compute effective combined rate (1 + r1)*(1 + r2) - 1
          for (const r of orderedRates) {
            const rScaled = parseTaxRatePercentageToScaled(r.ratePercentage.toString());
            cumulativeMultiplierNumerator = divideBigIntHalfUp(
              cumulativeMultiplierNumerator * (TAX_RATE_PERCENT_DIVISOR + rScaled),
              TAX_RATE_PERCENT_DIVISOR,
            );
          }
          const effectiveCombinedRate = cumulativeMultiplierNumerator - TAX_RATE_PERCENT_DIVISOR;
          const { netBaseMinorUnits, taxMinorUnits: totalExtractedTax } =
            extractInclusiveNetAndTaxMinorUnits(preTaxBaseMinor, effectiveCombinedRate);

          finalLineNetBaseMinor = netBaseMinorUnits;
          let runningTaxBase = netBaseMinorUnits;
          let remainingTax = totalExtractedTax;

          for (let rIdx = 0; rIdx < orderedRates.length; rIdx++) {
            const rate = orderedRates[rIdx];
            const rateStr = rate.ratePercentage.toString();
            let componentTax =
              rIdx === orderedRates.length - 1
                ? remainingTax
                : calculateExclusiveTaxMinorUnits(runningTaxBase, rateStr);
            if (hasPartialExemption) {
              componentTax = applyPartialExemptionMinorUnits(componentTax, exemptionPercentageStr);
            }
            remainingTax -= componentTax;
            runningTaxBase += componentTax;
            lineTotalTaxMinor += componentTax;

            dbLineInserts.push({
              invoiceItemId: line.itemId || null,
              taxCategoryId: line.taxCategoryId || null,
              taxRateId: rate.id || null,
              taxRateCode: rate.code || null,
              taxRatePercentage: new Prisma.Decimal(rateStr),
              taxableBaseMinorUnits: netBaseMinorUnits,
              taxMinorUnits: componentTax,
              taxableBaseDecimal: new Prisma.Decimal(toDecimalUnits(netBaseMinorUnits, currency)),
              taxDecimal: new Prisma.Decimal(toDecimalUnits(componentTax, currency)),
              isCompound: Boolean(rate.isCompound),
              compoundOrder: rate.compoundPriority ?? rIdx + 1,
              isExempt: false,
              isReverseCharge: false,
              metadata: {
                description: line.description,
                rateVersion: rate.versionNumber ?? 1,
                isTaxInclusive: true,
              },
            });
          }
        }

        // Inclusive total NEVER adds tax twice: line total equals net gross after discount!
        finalTotalMinor += lineAfterDiscountMinor;
      } else {
        // Tax-exclusive calculation (independent non-compound AND compound sequential)
        let priorTaxAccumulator = BigInt(0);

        for (let rIdx = 0; rIdx < orderedRates.length; rIdx++) {
          const rate = orderedRates[rIdx];
          const rateStr = rate.ratePercentage.toString();

          // Compound rate applies on base + accumulated prior tax; non-compound applies on preTaxBaseMinor
          const currentTaxableBase =
            rate.isCompound && rIdx > 0 ? preTaxBaseMinor + priorTaxAccumulator : preTaxBaseMinor;

          let rateTaxMinor = calculateExclusiveTaxMinorUnits(currentTaxableBase, rateStr);

          if (hasPartialExemption) {
            rateTaxMinor = applyPartialExemptionMinorUnits(rateTaxMinor, exemptionPercentageStr);
          }

          priorTaxAccumulator += rateTaxMinor;
          lineTotalTaxMinor += rateTaxMinor;

          dbLineInserts.push({
            invoiceItemId: line.itemId || null,
            taxCategoryId: line.taxCategoryId || null,
            taxRateId: rate.id || null,
            taxRateCode: rate.code || null,
            taxRatePercentage: new Prisma.Decimal(rateStr),
            taxableBaseMinorUnits: currentTaxableBase,
            taxMinorUnits: rateTaxMinor,
            taxableBaseDecimal: new Prisma.Decimal(toDecimalUnits(currentTaxableBase, currency)),
            taxDecimal: new Prisma.Decimal(toDecimalUnits(rateTaxMinor, currency)),
            isCompound: Boolean(rate.isCompound),
            compoundOrder: rate.compoundPriority ?? rIdx + 1,
            isExempt: false,
            isReverseCharge: false,
            metadata: {
              description: line.description,
              rateVersion: rate.versionNumber ?? 1,
              isTaxInclusive: false,
            },
          });
        }

        // Exclusive total = lineAfterDiscountMinor + lineTotalTaxMinor
        finalTotalMinor += lineAfterDiscountMinor + lineTotalTaxMinor;
      }

      const primaryRate = orderedRates[0];
      const combinedScaled = orderedRates.reduce(
        (acc, r) => acc + parseTaxRatePercentageToScaled(r.ratePercentage.toString()),
        BigInt(0),
      );
      const combinedRatePct = Number(combinedScaled) / 1_000_000;

      totalTaxableBaseMinor += finalLineNetBaseMinor;
      totalTaxMinor += lineTotalTaxMinor;

      lineResults.push({
        itemId: line.itemId,
        description: line.description,
        taxCategoryId: line.taxCategoryId,
        taxRateId: primaryRate?.id,
        taxRateCode:
          orderedRates.length > 1
            ? orderedRates.map((r) => r.code).join('+')
            : primaryRate?.code,
        taxRatePercentage: combinedRatePct,
        taxableBaseMinorUnits: finalLineNetBaseMinor,
        taxableBaseDecimal: toDecimalUnits(finalLineNetBaseMinor, currency),
        taxMinorUnits: lineTotalTaxMinor,
        taxDecimal: toDecimalUnits(lineTotalTaxMinor, currency),
        isExempt: false,
        isReverseCharge: false,
      });
    }

    const subtotalDecimal = toDecimalUnits(totalSubtotalMinor, currency);
    const discountDecimal = toDecimalUnits(totalDiscountMinor, currency);
    const taxDecimal = toDecimalUnits(totalTaxMinor, currency);
    const totalDecimal = toDecimalUnits(finalTotalMinor, currency);

    // 7. Build deterministic canonical JSON snapshot and compute SHA-256 hash
    const snapshot = {
      organisationId: request.organisationId,
      currency,
      customerCountryCode: customerCountry,
      customerStateOrProvince: request.customerStateOrProvince || null,
      customerTaxId: customerTaxId || null,
      hasVerifiedTaxId,
      customerType,
      isTaxInclusive: defaultTaxInclusive,
      discountAfterTax,
      isReverseCharge,
      reverseChargeNote: reverseChargeNote || null,
      isExempt: isCustomerFullyExempt,
      exemptionReason: exemptionReason || null,
      exemptionPercentage: exemptionPercentageStr,
      jurisdictionCode: jurisdiction?.code || null,
      jurisdictionName: jurisdiction?.name || null,
      applicableRuleName: applicableRuleName || null,
      effectiveDate: effectiveDate.toISOString(),
      subtotalMinorUnits: totalSubtotalMinor.toString(),
      discountMinorUnits: totalDiscountMinor.toString(),
      taxableBaseMinorUnits: totalTaxableBaseMinor.toString(),
      taxMinorUnits: totalTaxMinor.toString(),
      totalMinorUnits: finalTotalMinor.toString(),
      subtotalDecimal,
      taxDecimal,
      totalDecimal,
      appliedRateBreakdown: dbLineInserts.map((dl) => ({
        invoiceItemId: dl.invoiceItemId,
        taxRateCode: dl.taxRateCode,
        taxRatePercentage: dl.taxRatePercentage.toString(),
        taxableBaseMinorUnits: dl.taxableBaseMinorUnits.toString(),
        taxMinorUnits: dl.taxMinorUnits.toString(),
        isCompound: Boolean(dl.isCompound),
        compoundOrder: dl.compoundOrder ?? 1,
      })),
      lines: lineResults.map((lr) => ({
        ...lr,
        taxableBaseMinorUnits: lr.taxableBaseMinorUnits.toString(),
        taxMinorUnits: lr.taxMinorUnits.toString(),
      })),
      timestamp: new Date().toISOString(),
    };

    const snapshotHash = crypto.createHash('sha256').update(canonicalizeTaxJson(snapshot)).digest('hex');

    let calculationId: string | undefined = undefined;

    // 8. Persist authoritative calculation snapshot
    if (shouldPersist) {
      const createdCalculation = await this.prisma.taxCalculation.create({
        data: {
          organisationId: request.organisationId,
          jurisdictionId: jurisdiction?.id || null,
          currency,
          subtotalMinorUnits: totalSubtotalMinor,
          discountMinorUnits: totalDiscountMinor,
          taxableBaseMinorUnits: totalTaxableBaseMinor,
          taxMinorUnits: totalTaxMinor,
          totalMinorUnits: finalTotalMinor,
          subtotalDecimal: new Prisma.Decimal(subtotalDecimal),
          taxDecimal: new Prisma.Decimal(taxDecimal),
          totalDecimal: new Prisma.Decimal(totalDecimal),
          isTaxInclusive: defaultTaxInclusive,
          isReverseCharge,
          isExempt: isCustomerFullyExempt,
          exemptionReason: exemptionReason || null,
          sourceType: request.sourceType || TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          sourceId: effectiveSourceId,
          calculationSnapshot: snapshot,
          snapshotHash,
          lines: {
            create: dbLineInserts,
          },
        },
      });

      calculationId = createdCalculation.id;

      await this.auditService.recordEvent({
        organisationId: request.organisationId,
        action: TAX_AUDIT_ACTION.TAX_CALCULATED,
        actorId: options?.actorId,
        actorType: options?.actorId ? 'USER' : 'SYSTEM',
        newState: {
          calculationId,
          snapshotHash,
          jurisdictionCode: jurisdiction?.code,
          taxDecimal,
          isReverseCharge,
          isExempt: isCustomerFullyExempt,
          discountAfterTax,
        },
        notes: `Calculated tax of ${taxDecimal} ${currency} (Jurisdiction: ${jurisdiction?.code || 'None'})`,
      });
    }

    return {
      calculationId,
      currency,
      subtotalMinorUnits: totalSubtotalMinor,
      subtotalDecimal,
      discountMinorUnits: totalDiscountMinor,
      discountDecimal,
      taxableBaseMinorUnits: totalTaxableBaseMinor,
      taxableBaseDecimal: toDecimalUnits(totalTaxableBaseMinor, currency),
      taxMinorUnits: totalTaxMinor,
      taxDecimal,
      totalMinorUnits: finalTotalMinor,
      totalDecimal,
      isTaxInclusive: defaultTaxInclusive,
      jurisdictionCode: jurisdiction?.code,
      applicableRuleName,
      lines: lineResults,
      snapshotHash,
    };
  }

  /**
   * Lists persisted calculations scoped by organisation (or global for platform admin).
   */
  async listCalculations(filter: { organisationId?: string; limit?: number; offset?: number }) {
    const where: any = {};
    if (filter.organisationId) where.organisationId = filter.organisationId;

    const [items, total] = await Promise.all([
      this.prisma.taxCalculation.findMany({
        where,
        include: {
          jurisdiction: { select: { id: true, code: true, name: true } },
          lines: true,
        },
        orderBy: { createdAt: 'desc' },
        take: filter.limit || 50,
        skip: filter.offset || 0,
      }),
      this.prisma.taxCalculation.count({ where }),
    ]);

    return {
      items,
      total,
      limit: filter.limit || 50,
      offset: filter.offset || 0,
    };
  }

  /**
   * Retrieves the authoritative tax breakdown for a specific invoice, enforcing tenant isolation.
   */
  async getInvoiceTaxBreakdown(invoiceId: string, organisationId: string) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        taxCalculation: {
          include: {
            lines: true,
            jurisdiction: true,
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice '${invoiceId}' not found`);
    }

    if (invoice.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant invoice tax breakdown');
    }

    return {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      currency: invoice.currency,
      subtotalMinorUnits: invoice.subtotalMinorUnits.toString(),
      discountMinorUnits: invoice.discountMinorUnits.toString(),
      taxMinorUnits: invoice.taxMinorUnits.toString(),
      totalMinorUnits: invoice.totalMinorUnits.toString(),
      isTaxInclusive: invoice.isTaxInclusive,
      taxCalculation: invoice.taxCalculation,
    };
  }

  /**
   * Retrieves a calculation snapshot and verifies SHA-256 cryptographic integrity.
   */
  async verifyCalculationIntegrity(id: string): Promise<{
    isValid: boolean;
    calculation: any;
    expectedHash: string;
    actualHash: string;
  }> {
    const calc = await this.prisma.taxCalculation.findUnique({
      where: { id },
      include: { lines: true, jurisdiction: true },
    });
    if (!calc) {
      throw new NotFoundException(`Tax calculation '${id}' not found`);
    }

    const recomputedHash = crypto
      .createHash('sha256')
      .update(canonicalizeTaxJson(calc.calculationSnapshot))
      .digest('hex');

    const isValid = recomputedHash === calc.snapshotHash;

    return {
      isValid,
      calculation: calc,
      expectedHash: calc.snapshotHash,
      actualHash: recomputedHash,
    };
  }

  async getCalculationById(id: string, organisationId?: string) {
    const calc = await this.prisma.taxCalculation.findUnique({
      where: { id },
      include: {
        lines: true,
        jurisdiction: true,
      },
    });
    if (!calc) {
      throw new NotFoundException(`Tax calculation '${id}' not found`);
    }
    if (organisationId && calc.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant tax calculation');
    }
    return calc;
  }
}
