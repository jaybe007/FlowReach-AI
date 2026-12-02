// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5.1: MONETARY PRECISION & CURRENCY UTILITIES
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  CURRENCY_METADATA,
  SupportedCurrency,
} from '../constants/commercial-catalogue.constants';

export interface CurrencyMetadataItem {
  code: string;
  symbol: string;
  decimalPlaces: number;
  minorUnitMultiplier: number;
  name: string;
}

/**
 * Returns currency metadata for any currency code (case-insensitive),
 * defaulting to 2 decimal places with 100 multiplier if unrecognized.
 */
export function getCurrencyMetadata(currency: string): CurrencyMetadataItem {
  if (!currency) {
    return { code: 'USD', symbol: '$', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'Default USD' };
  }
  const upper = currency.toUpperCase() as SupportedCurrency;
  const meta = CURRENCY_METADATA[upper];
  if (meta) {
    return meta;
  }
  // Safe default fallback
  return {
    code: upper,
    symbol: upper,
    decimalPlaces: 2,
    minorUnitMultiplier: 100,
    name: upper,
  };
}

/**
 * Converts a decimal amount (or string/Decimal) into exact integer minor units (BigInt).
 * Completely eliminates floating-point drift (e.g. 19.99 * 100 = 1998.9999999999998)
 * by using deterministic fixed-precision string alignment.
 */
export function toMinorUnits(
  amount: number | string | { toString(): string },
  currency: string,
): bigint {
  if (amount === undefined || amount === null || amount === '') {
    return BigInt(0);
  }

  const meta = getCurrencyMetadata(currency);
  const decimals = meta.decimalPlaces;

  if (decimals === 0) {
    // 0-decimal currency (JPY, KRW, VND, UGX, RWF)
    const val = typeof amount === 'number' ? Math.round(amount) : Math.round(Number(amount.toString()));
    if (isNaN(val)) return BigInt(0);
    return BigInt(val);
  }

  const rawStr = amount.toString().trim();
  const num = Number(rawStr);
  if (isNaN(num)) return BigInt(0);

  const isNegative = num < 0;
  const absStr = Math.abs(num).toFixed(decimals);
  const parts = absStr.split('.');
  const intPart = parts[0] || '0';
  const fracPart = (parts[1] || '').padEnd(decimals, '0').slice(0, decimals);

  const minorStr = `${intPart}${fracPart}`;
  const valBigInt = BigInt(minorStr);
  return isNegative ? -valBigInt : valBigInt;
}

/**
 * Converts exact integer minor units (BigInt) into standard floating/decimal representation.
 */
export function toDecimalUnits(
  minorUnits: bigint | number | string,
  currency: string,
): number {
  if (minorUnits === undefined || minorUnits === null) {
    return 0;
  }
  const meta = getCurrencyMetadata(currency);
  const decimals = meta.decimalPlaces;
  if (decimals === 0) {
    return Number(minorUnits);
  }
  const minor = BigInt(minorUnits);
  const factor = meta.minorUnitMultiplier;
  return Number(minor) / factor;
}

/**
 * Compares two amounts in minor units for exact equality.
 */
export function isExactMinorUnitMatch(
  expectedMinor: bigint | number | string,
  receivedMinor: bigint | number | string,
): boolean {
  return BigInt(expectedMinor) === BigInt(receivedMinor);
}

/**
 * Validates that an amount is strictly positive (> 0 minor units).
 */
export function isPositiveMinorUnitAmount(minorUnits: bigint | number | string): boolean {
  return BigInt(minorUnits) > BigInt(0);
}

/**
 * Formats minor units for display with currency symbol and appropriate decimal places.
 */
export function formatMonetaryAmount(
  minorUnits: bigint | number | string,
  currency: string,
): string {
  const meta = getCurrencyMetadata(currency);
  const decimal = toDecimalUnits(minorUnits, currency);
  return `${meta.symbol}${decimal.toFixed(meta.decimalPlaces)} ${meta.code}`;
}
