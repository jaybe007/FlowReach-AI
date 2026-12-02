// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX VERIFICATION SERVICE & ADAPTER INTERFACE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';

export interface TaxIdVerificationRequest {
  countryCode: string;
  taxIdNumber: string;
  taxType?: string;
  legalEntityName?: string;
}

export interface TaxIdVerificationResult {
  provider: string;
  isFormatValid: boolean;
  isAuthoritativelyVerified: boolean;
  recommendedStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  normalizedTaxId: string;
  reason?: string;
  verifiedAt?: string;
  evidence: Record<string, any>;
}

/**
 * Provider-independent verification adapter interface.
 * Future external adapters (VIES EU, HMRC UK, FIRS NG, ATO ABN) implement this
 * contract without requiring modifications to the core tax engine.
 */
export interface TaxVerificationAdapter {
  readonly providerCode: string;
  readonly supportedCountries: string[] | '*';
  verify(request: TaxIdVerificationRequest): Promise<TaxIdVerificationResult>;
}

/**
 * Built-in deterministic syntax validator adapter.
 * Never fabricates authoritative government registry verification; validates
 * statutory syntax and routes valid IDs for administrator or external provider confirmation.
 */
export class SyntaxFormatVerificationAdapter implements TaxVerificationAdapter {
  readonly providerCode = 'BUILTIN_SYNTAX_VALIDATOR';
  readonly supportedCountries = '*' as const;

  async verify(request: TaxIdVerificationRequest): Promise<TaxIdVerificationResult> {
    const cleaned = request.taxIdNumber.trim().toUpperCase().replace(/[\s-]/g, '');
    const country = request.countryCode.trim().toUpperCase();

    const formatCheck = this.checkSyntax(country, cleaned);

    return {
      provider: this.providerCode,
      isFormatValid: formatCheck.isValid,
      isAuthoritativelyVerified: false, // Never claim legal registry verification from syntax alone
      recommendedStatus: formatCheck.isValid ? 'PENDING' : 'REJECTED',
      normalizedTaxId: cleaned,
      reason: formatCheck.isValid
        ? 'Format syntax valid; awaiting authoritative provider or administrator verification.'
        : formatCheck.reason,
      evidence: {
        adapter: this.providerCode,
        countryCode: country,
        checkedAt: new Date().toISOString(),
        authoritativeExternalCheckPerformed: false,
      },
    };
  }

  private checkSyntax(country: string, cleaned: string): { isValid: boolean; reason?: string } {
    switch (country) {
      case 'NG':
        if (/^\d{8,14}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'Nigerian TIN must contain 8-14 numeric digits' };
      case 'GB':
        if (/^(GB)?\d{9}(\d{3})?$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'UK VAT number must contain 9 or 12 digits (optional GB prefix)' };
      case 'DE':
        if (/^(DE)?\d{9}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'German USt-IdNr must be DE followed by 9 numeric digits' };
      case 'FR':
        if (/^(FR)?[A-Z0-9]{2}\d{9}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'French TVA number must be FR + 2 characters + 9 digits' };
      case 'IE':
        if (/^(IE)?\d{7}[A-Z]{1,2}$/.test(cleaned) || /^(IE)?\d[A-Z0-9+*]\d{5}[A-Z]$/.test(cleaned)) {
          return { isValid: true };
        }
        return { isValid: false, reason: 'Irish VAT number format invalid' };
      case 'US':
        if (/^\d{9}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'US EIN must contain exactly 9 numeric digits' };
      case 'CA':
        if (/^\d{9}(RT\d{4})?$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'Canadian GST/HST Business Number must contain 9 digits (optional RT0001)' };
      case 'AU':
        if (/^\d{11}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'Australian ABN must contain 11 numeric digits' };
      case 'ZA':
        if (/^4\d{9}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'South African VAT number must be 10 digits starting with 4' };
      default:
        if (cleaned.length >= 5 && /^[A-Z0-9]+$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'Tax ID number must contain at least 5 alphanumeric characters' };
    }
  }
}

@Injectable()
export class TaxVerificationService {
  private readonly logger = new Logger(TaxVerificationService.name);
  private readonly adapters = new Map<string, TaxVerificationAdapter>();
  private readonly defaultAdapter = new SyntaxFormatVerificationAdapter();

  constructor() {
    this.registerAdapter(this.defaultAdapter);
  }

  /**
   * Registers an external or custom TaxVerificationAdapter (e.g., VIES, HMRC, FIRS).
   */
  registerAdapter(adapter: TaxVerificationAdapter): void {
    this.adapters.set(adapter.providerCode, adapter);
    this.logger.log(`Registered tax verification adapter: ${adapter.providerCode}`);
  }

  /**
   * Lists registered verification adapters without exposing credentials.
   */
  listAdapters(): Array<{ providerCode: string; supportedCountries: string[] | '*' }> {
    return Array.from(this.adapters.values()).map((a) => ({
      providerCode: a.providerCode,
      supportedCountries: a.supportedCountries,
    }));
  }

  /**
   * Verifies a tax ID using the specified adapter or the best matching registered adapter.
   * Falls back gracefully to syntax validation if an external adapter fails or times out.
   */
  async verifyTaxId(
    request: TaxIdVerificationRequest,
    preferredProvider?: string,
    timeoutMs = 5000,
  ): Promise<TaxIdVerificationResult> {
    const adapter =
      (preferredProvider && this.adapters.get(preferredProvider)) ||
      this.findAdapterForCountry(request.countryCode) ||
      this.defaultAdapter;

    try {
      const result = await Promise.race<TaxIdVerificationResult>([
        adapter.verify(request),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Verification provider ${adapter.providerCode} timed out`)), timeoutMs),
        ),
      ]);
      return result;
    } catch (err: any) {
      this.logger.warn(
        `Tax verification adapter '${adapter.providerCode}' failed (${err.message}); falling back to syntax validator`,
      );
      const fallback = await this.defaultAdapter.verify(request);
      return {
        ...fallback,
        evidence: {
          ...fallback.evidence,
          fallbackTriggered: true,
          primaryProviderError: err.message,
        },
      };
    }
  }

  private findAdapterForCountry(countryCode: string): TaxVerificationAdapter | undefined {
    const upper = countryCode.toUpperCase();
    for (const adapter of this.adapters.values()) {
      if (Array.isArray(adapter.supportedCountries) && adapter.supportedCountries.includes(upper)) {
        return adapter;
      }
    }
    return undefined;
  }
}
