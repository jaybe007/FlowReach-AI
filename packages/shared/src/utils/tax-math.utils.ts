// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7.10: DETERMINISTIC ZERO-FLOAT TAX MATH UTILS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

/**
 * Standard percentage scale: 10^6 per 1% => 100% = 100_000_000 (10^8).
 * Supports rates with up to 6 decimal places (e.g., 7.5%, 9.975%, 0.125%, 0.000125%)
 * strictly via deterministic string parsing and BigInt arithmetic — ZERO JS float math.
 */
export const TAX_RATE_SCALE_DIGITS = 6;
export const TAX_RATE_PERCENT_DIVISOR = BigInt(100_000_000); // 100 * 10^6

/**
 * Normalizes a numeric/string/Decimal-like input to a plain fixed decimal string
 * without scientific notation (e.g. 1e-7 -> "0.0000001").
 */
export function normalizeDecimalString(value: string | number | { toString(): string }): string {
  const raw = (typeof value === 'string' ? value : value.toString()).trim();
  if (!raw) return '0';

  // Handle scientific notation if a JS number like 1e-7 was passed
  if (/[eE]/.test(raw)) {
    const match = raw.match(/^([+-]?)(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);
    if (!match) {
      throw new Error(`Invalid decimal value: "${raw}"`);
    }
    const sign = match[1] === '-' ? '-' : '';
    const intPart = match[2];
    const fracPart = match[3] || '';
    const exp = parseInt(match[4], 10);
    const digits = intPart + fracPart;
    const newDecimalPos = intPart.length + exp;

    if (newDecimalPos <= 0) {
      return `${sign}0.${'0'.repeat(-newDecimalPos)}${digits}`;
    }
    if (newDecimalPos >= digits.length) {
      return `${sign}${digits}${'0'.repeat(newDecimalPos - digits.length)}`;
    }
    return `${sign}${digits.slice(0, newDecimalPos)}.${digits.slice(newDecimalPos)}`;
  }

  if (!/^[+-]?\d+(\.\d+)?$/.test(raw)) {
    throw new Error(`Invalid decimal value: "${raw}"`);
  }
  return raw;
}

/**
 * Deterministically parses a decimal string/number/Prisma.Decimal into a scaled BigInt
 * with half-up rounding at `scaleDigits` decimal places. Never uses floating-point multiplication.
 *
 * Example: parseDecimalToScaledBigInt("9.975", 6) -> 9975000n
 * Example: parseDecimalToScaledBigInt("0.125", 6) -> 125000n
 */
export function parseDecimalToScaledBigInt(
  value: string | number | { toString(): string },
  scaleDigits: number,
): bigint {
  const normalized = normalizeDecimalString(value);
  const isNegative = normalized.startsWith('-');
  const unsigned = normalized.replace(/^[+-]/, '');
  const [intStr, fracStr = ''] = unsigned.split('.');

  const paddedFrac = fracStr.padEnd(scaleDigits + 1, '0');
  const keptFrac = paddedFrac.slice(0, scaleDigits);
  const nextDigit = parseInt(paddedFrac[scaleDigits] || '0', 10);

  let scaled = BigInt(intStr + keptFrac);
  if (nextDigit >= 5) {
    scaled += BigInt(1);
  }
  return isNegative ? -scaled : scaled;
}

/**
 * Parses a tax percentage (e.g., "7.5", "9.975", "0.125", "8.8755") into scaled BigInt
 * relative to TAX_RATE_PERCENT_DIVISOR (100% = 100_000_000n).
 */
export function parseTaxRatePercentageToScaled(
  ratePercentage: string | number | { toString(): string },
): bigint {
  return parseDecimalToScaledBigInt(ratePercentage, TAX_RATE_SCALE_DIGITS);
}

/**
 * Deterministic half-up integer division for BigInt: roundHalfUp(numerator / denominator).
 * Supports both positive and negative numerators with positive denominator.
 */
export function divideBigIntHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= BigInt(0)) {
    throw new Error('Denominator must be strictly positive');
  }
  if (numerator >= BigInt(0)) {
    return (numerator + denominator / BigInt(2)) / denominator;
  }
  return -((-numerator + denominator / BigInt(2)) / denominator);
}

/**
 * Multiplies an integer minor-unit amount by a decimal quantity (e.g., 1.5, 2.75, 100)
 * using pure string-parsed BigInt arithmetic and half-up rounding.
 */
export function multiplyMinorUnitsByQuantity(
  unitPriceMinorUnits: bigint,
  quantity: string | number | { toString(): string },
): bigint {
  const qtyScaleDigits = 6;
  const qtyScaled = parseDecimalToScaledBigInt(quantity, qtyScaleDigits);
  const divisor = BigInt(10 ** qtyScaleDigits);
  return divideBigIntHalfUp(unitPriceMinorUnits * qtyScaled, divisor);
}

/**
 * Calculates tax in integer minor units for tax-exclusive pricing using deterministic
 * string-parsed BigInt arithmetic (half-up rounding).
 */
export function calculateExclusiveTaxMinorUnits(
  taxableBaseMinorUnits: bigint,
  ratePercentage: string | number | { toString(): string },
): bigint {
  if (taxableBaseMinorUnits <= BigInt(0)) return BigInt(0);
  const scaledRate = parseTaxRatePercentageToScaled(ratePercentage);
  if (scaledRate <= BigInt(0)) return BigInt(0);
  return divideBigIntHalfUp(taxableBaseMinorUnits * scaledRate, TAX_RATE_PERCENT_DIVISOR);
}

/**
 * Extracts net taxable base and tax in integer minor units from a tax-inclusive gross amount.
 * Guarantees: netBaseMinorUnits + taxMinorUnits === grossMinorUnits (tax is NEVER added twice).
 */
export function extractInclusiveNetAndTaxMinorUnits(
  grossMinorUnits: bigint,
  combinedScaledRate: bigint,
): { netBaseMinorUnits: bigint; taxMinorUnits: bigint } {
  if (grossMinorUnits <= BigInt(0) || combinedScaledRate <= BigInt(0)) {
    return { netBaseMinorUnits: grossMinorUnits, taxMinorUnits: BigInt(0) };
  }
  const denominator = TAX_RATE_PERCENT_DIVISOR + combinedScaledRate;
  const netBaseMinorUnits = divideBigIntHalfUp(
    grossMinorUnits * TAX_RATE_PERCENT_DIVISOR,
    denominator,
  );
  const taxMinorUnits = grossMinorUnits - netBaseMinorUnits;
  return { netBaseMinorUnits, taxMinorUnits };
}

/**
 * Applies a partial exemption percentage (0 to 100) deterministically in BigInt.
 */
export function applyPartialExemptionMinorUnits(
  taxMinorUnits: bigint,
  exemptionPercentage: string | number | { toString(): string },
): bigint {
  if (taxMinorUnits <= BigInt(0)) return BigInt(0);
  const scaledExemption = parseTaxRatePercentageToScaled(exemptionPercentage);
  if (scaledExemption <= BigInt(0)) return taxMinorUnits;
  if (scaledExemption >= TAX_RATE_PERCENT_DIVISOR) return BigInt(0);
  const remainingRatio = TAX_RATE_PERCENT_DIVISOR - scaledExemption;
  return divideBigIntHalfUp(taxMinorUnits * remainingRatio, TAX_RATE_PERCENT_DIVISOR);
}

/**
 * Computes exact cumulative proportional allocation/reversal so that multiple partial
 * payments or partial credit notes reconcile with ZERO rounding residual on completion.
 */
export function computeCumulativeProportionalMinorUnits(params: {
  newCumulativeAppliedMinor: bigint;
  totalInvoiceMinor: bigint;
  totalInvoiceTaxMinor: bigint;
  previouslyRecognizedTaxMinor: bigint;
}): bigint {
  const {
    newCumulativeAppliedMinor,
    totalInvoiceMinor,
    totalInvoiceTaxMinor,
    previouslyRecognizedTaxMinor,
  } = params;

  if (totalInvoiceMinor <= BigInt(0) || totalInvoiceTaxMinor <= BigInt(0)) {
    return BigInt(0);
  }

  let cumulativeTarget: bigint;
  if (newCumulativeAppliedMinor >= totalInvoiceMinor) {
    // Final / 100% completion: exact reconciliation with zero rounding residual
    cumulativeTarget = totalInvoiceTaxMinor;
  } else {
    cumulativeTarget = divideBigIntHalfUp(
      newCumulativeAppliedMinor * totalInvoiceTaxMinor,
      totalInvoiceMinor,
    );
    if (cumulativeTarget > totalInvoiceTaxMinor) {
      cumulativeTarget = totalInvoiceTaxMinor;
    }
  }

  const delta = cumulativeTarget - previouslyRecognizedTaxMinor;
  return delta > BigInt(0) ? delta : BigInt(0);
}
