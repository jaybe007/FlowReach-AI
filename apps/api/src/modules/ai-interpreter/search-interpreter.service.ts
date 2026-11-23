import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  INaturalSearchInterpretation,
  MASTER_INDUSTRIES,
  SUPPORTED_COUNTRIES,
} from '@flowreach/shared';

@Injectable()
export class SearchInterpreterService {
  private readonly logger = new Logger(SearchInterpreterService.name);
  private readonly openAiApiKey?: string;
  private readonly openAiModel: string;

  constructor(private readonly configService: ConfigService) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.openAiModel =
      this.configService.get<string>('OPENAI_MODEL') || 'gpt-4o-mini';
  }

  /**
   * Interprets natural language search queries into structured parameters.
   * Employs defensive prompt engineering, sanitization, and deterministic fallback.
   */
  async interpretQuery(
    rawQuery: string,
  ): Promise<INaturalSearchInterpretation> {
    const sanitized = this.sanitizeInput(rawQuery);

    if (this.openAiApiKey && this.openAiApiKey.trim().length > 0) {
      try {
        const aiResult = await this.interpretWithOpenAI(sanitized);
        if (aiResult) {
          return aiResult;
        }
      } catch (err: any) {
        this.logger.warn(
          `OpenAI interpretation failed (${err.message}). Falling back to rule-based engine.`,
        );
      }
    }

    return this.fallbackRuleInterpreter(sanitized);
  }

  private sanitizeInput(input: string): string {
    if (!input) return '';
    // Limit query length to prevent buffer/token abuse
    let sanitized = input.trim().slice(0, 500);

    // Strip attempts to override system prompts or inject instructions
    sanitized = sanitized.replace(
      /(ignore\s+previous\s+instructions|system\s+prompt|system\s*:|assistant\s*:|developer\s*:)/gi,
      '',
    );
    return sanitized.trim();
  }

  private async interpretWithOpenAI(
    query: string,
  ): Promise<INaturalSearchInterpretation | null> {
    const systemPrompt = `You are an enterprise Business Search Query Interpreter for FlowReach AI.
Your task is to parse a user's natural language request into a structured JSON query object for a business discovery directory.

The supported 20 Master Industry codes are:
${MASTER_INDUSTRIES.map((m) => `${m.code} (${m.name})`).join(', ')}

Return ONLY a valid JSON object matching this schema:
{
  "extractedKeyword": "the core business or service term to search, e.g. real estate companies, dental clinics",
  "categoryCode": "closest matching code from the 20 master codes or null",
  "industry": "Industry name or null",
  "countryCode": "2-letter ISO country code, e.g. NG, GB, US, AU, CA, DE, AE, ZA or null",
  "countryName": "Full country name or null",
  "cityOrRegion": "City, town, or region name, e.g. London, Lagos, Dubai, New York or null",
  "requestedRadiusMeters": number in meters if distance/radius requested, or 15000,
  "requiresWebsite": boolean (true if user asked for businesses with websites),
  "requiresContact": boolean (true if user asked for businesses with phone/email),
  "targetCount": number of businesses requested (default 15, max 50),
  "confidenceScore": number between 0.0 and 1.0
}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openAiApiKey}`,
      },
      body: JSON.stringify({
        model: this.openAiModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API status ${response.status}`);
    }

    const data = (await response.json()) as any;
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content);

    return {
      rawQuery: query,
      extractedKeyword: parsed.extractedKeyword || query,
      categoryCode: parsed.categoryCode || undefined,
      industry: parsed.industry || undefined,
      countryCode: parsed.countryCode?.toUpperCase() || undefined,
      countryName: parsed.countryName || undefined,
      cityOrRegion: parsed.cityOrRegion || undefined,
      requestedRadiusMeters: parsed.requestedRadiusMeters || 15000,
      requiresWebsite: Boolean(parsed.requiresWebsite),
      requiresContact: Boolean(parsed.requiresContact),
      targetCount: parsed.targetCount || 15,
      confidenceScore: parsed.confidenceScore || 0.9,
    };
  }

  /**
   * Deterministic rule-based parser that maps keywords, locations, and industries
   */
  fallbackRuleInterpreter(query: string): INaturalSearchInterpretation {
    const lower = query.toLowerCase();

    // 1. Identify country
    let matchedCountryCode: string | undefined;
    let matchedCountryName: string | undefined;

    for (const c of SUPPORTED_COUNTRIES) {
      if (
        lower.includes(c.name.toLowerCase()) ||
        new RegExp(`\\b${c.code.toLowerCase()}\\b`).test(lower)
      ) {
        matchedCountryCode = c.code;
        matchedCountryName = c.name;
        break;
      }
    }

    // Common city mapping
    const cityMap: Record<string, { city: string; countryCode: string }> = {
      london: { city: 'London', countryCode: 'GB' },
      manchester: { city: 'Manchester', countryCode: 'GB' },
      birmingham: { city: 'Birmingham', countryCode: 'GB' },
      lagos: { city: 'Lagos', countryCode: 'NG' },
      abuja: { city: 'Abuja', countryCode: 'NG' },
      ibadan: { city: 'Ibadan', countryCode: 'NG' },
      'new york': { city: 'New York', countryCode: 'US' },
      houston: { city: 'Houston', countryCode: 'US' },
      dubai: { city: 'Dubai', countryCode: 'AE' },
      sydney: { city: 'Sydney', countryCode: 'AU' },
      melbourne: { city: 'Melbourne', countryCode: 'AU' },
      toronto: { city: 'Toronto', countryCode: 'CA' },
      berlin: { city: 'Berlin', countryCode: 'DE' },
      johannesburg: { city: 'Johannesburg', countryCode: 'ZA' },
      'cape town': { city: 'Cape Town', countryCode: 'ZA' },
    };

    let matchedCity: string | undefined;
    for (const [cityName, info] of Object.entries(cityMap)) {
      if (lower.includes(cityName)) {
        matchedCity = info.city;
        if (!matchedCountryCode) {
          matchedCountryCode = info.countryCode;
        }
        break;
      }
    }

    // 2. Identify industry & category
    let matchedCategoryCode: string | undefined;
    let matchedIndustryName: string | undefined;

    for (const ind of MASTER_INDUSTRIES) {
      if (lower.includes(ind.name.toLowerCase())) {
        matchedCategoryCode = ind.code;
        matchedIndustryName = ind.name;
        break;
      }
      for (const kw of ind.keywords) {
        if (lower.includes(kw.toLowerCase())) {
          matchedCategoryCode = ind.code;
          matchedIndustryName = ind.name;
          break;
        }
      }
      if (matchedCategoryCode) break;
    }

    // 3. Extract core keyword
    let cleanKeyword = query
      .replace(/find\s+/i, '')
      .replace(/search\s+for\s+/i, '')
      .replace(/in\s+([a-zA-Z\s,]+)$/i, '')
      .trim();

    if (!cleanKeyword) {
      cleanKeyword = matchedIndustryName || query;
    }

    const requiresWebsite =
      lower.includes('website') || lower.includes('online');
    const requiresContact =
      lower.includes('phone') ||
      lower.includes('contact') ||
      lower.includes('email');

    return {
      rawQuery: query,
      extractedKeyword: cleanKeyword,
      industry: matchedIndustryName,
      categoryCode: matchedCategoryCode,
      countryCode: matchedCountryCode,
      countryName: matchedCountryName,
      cityOrRegion: matchedCity,
      requestedRadiusMeters: 15000,
      requiresWebsite,
      requiresContact,
      targetCount: 15,
      confidenceScore: matchedCategoryCode && matchedCountryCode ? 0.85 : 0.65,
    };
  }
}
