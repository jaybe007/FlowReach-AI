import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RawBusinessData } from '../providers/provider.interface';

export interface DeduplicationMatchResult {
  isMatch: boolean;
  confidenceScore: number;
  matchedProfileId?: string;
  matchReasons: string[];
}

@Injectable()
export class DeduplicationService {
  private readonly logger = new Logger(DeduplicationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Evaluates candidate business against existing profiles for the specified organisation
   */
  async findMatch(
    candidate: RawBusinessData,
    organisationId: string,
  ): Promise<DeduplicationMatchResult> {
    const reasons: string[] = [];
    const normalizedCandidateName = this.normalizeName(candidate.name);
    const normalizedCandidateDomain = this.normalizeDomain(candidate.website);
    const normalizedCandidatePhone = this.normalizePhone(candidate.phoneE164 || candidate.phoneRaw);

    // 1. Direct Provider Place ID Check
    if (candidate.providerBusinessId) {
      const existingProviderRecord =
        await this.prisma.businessProviderRecord.findUnique({
          where: {
            providerCode_providerReference: {
              providerCode: candidate.providerCode,
              providerReference: candidate.providerBusinessId,
            },
          },
          include: { businessProfile: true },
        });

      if (
        existingProviderRecord &&
        existingProviderRecord.businessProfile.organisationId === organisationId
      ) {
        return {
          isMatch: true,
          confidenceScore: 1.0,
          matchedProfileId: existingProviderRecord.businessProfileId,
          matchReasons: ['Exact provider unique ID match (100%)'],
        };
      }
    }

    // 2. Exact Domain Match within Organisation
    if (normalizedCandidateDomain) {
      const domainMatch = await this.prisma.businessProfile.findFirst({
        where: {
          organisationId,
          normalizedDomain: normalizedCandidateDomain,
        },
      });

      if (domainMatch) {
        reasons.push('Exact normalized website domain match');
        return {
          isMatch: true,
          confidenceScore: 0.95,
          matchedProfileId: domainMatch.id,
          matchReasons: reasons,
        };
      }
    }

    // 3. Exact Phone E.164 Match within Organisation
    if (normalizedCandidatePhone) {
      const phoneMatch = await this.prisma.businessProfile.findFirst({
        where: {
          organisationId,
          phoneE164: normalizedCandidatePhone,
        },
      });

      if (phoneMatch) {
        reasons.push('Exact E.164 phone number match');
        return {
          isMatch: true,
          confidenceScore: 0.92,
          matchedProfileId: phoneMatch.id,
          matchReasons: reasons,
        };
      }
    }

    // 4. Fuzzy Name Matching within Same City & Country
    if (normalizedCandidateName) {
      const potentialMatches = await this.prisma.businessProfile.findMany({
        where: {
          organisationId,
          countryCode: candidate.countryCode,
          ...(candidate.city ? { city: { contains: candidate.city, mode: 'insensitive' } } : {}),
        },
        take: 20,
      });

      for (const profile of potentialMatches) {
        const similarity = this.calculateStringSimilarity(
          normalizedCandidateName,
          profile.normalizedName,
        );

        if (similarity >= 0.88) {
          reasons.push(
            `Fuzzy name similarity (${Math.round(similarity * 100)}%) in same geographic locality`,
          );
          return {
            isMatch: true,
            confidenceScore: Number(similarity.toFixed(2)),
            matchedProfileId: profile.id,
            matchReasons: reasons,
          };
        }
      }
    }

    return {
      isMatch: false,
      confidenceScore: 0.0,
      matchReasons: [],
    };
  }

  normalizeName(name?: string): string {
    if (!name) return '';
    return name
      .toLowerCase()
      .replace(/\b(ltd|limited|inc|incorporated|corp|corporation|llc|plc|group|co|company)\b/gi, '')
      .replace(/[^a-z0-9]/g, '')
      .trim();
  }

  normalizeDomain(url?: string | null): string | null {
    if (!url) return null;
    try {
      let trimmed = url.trim().toLowerCase();
      if (!/^https?:\/\//i.test(trimmed)) {
        trimmed = `https://${trimmed}`;
      }
      const parsed = new URL(trimmed);
      let hostname = parsed.hostname;
      if (hostname.startsWith('www.')) {
        hostname = hostname.substring(4);
      }
      return hostname;
    } catch {
      return null;
    }
  }

  normalizePhone(phone?: string | null): string | null {
    if (!phone) return null;
    // Strip everything except plus and digits
    const cleaned = phone.replace(/[^\d+]/g, '');
    if (cleaned.length < 8) return null;
    return cleaned;
  }

  /**
   * Jaro-Winkler string similarity calculation (0.0 to 1.0)
   */
  calculateStringSimilarity(s1: string, s2: string): number {
    if (s1 === s2) return 1.0;
    if (!s1 || !s2) return 0.0;

    const m = this.jaroDistance(s1, s2);
    if (m < 0.7) return m;

    // Winkler prefix adjustment (up to 4 matching initial chars)
    let prefix = 0;
    for (let i = 0; i < Math.min(s1.length, s2.length, 4); i++) {
      if (s1[i] === s2[i]) prefix++;
      else break;
    }

    return m + prefix * 0.1 * (1 - m);
  }

  private jaroDistance(s1: string, s2: string): number {
    const l1 = s1.length;
    const l2 = s2.length;
    const matchDistance = Math.floor(Math.max(l1, l2) / 2) - 1;

    const s1Matches = new Array(l1).fill(false);
    const s2Matches = new Array(l2).fill(false);

    let matches = 0;
    for (let i = 0; i < l1; i++) {
      const start = Math.max(0, i - matchDistance);
      const end = Math.min(i + matchDistance + 1, l2);

      for (let j = start; j < end; j++) {
        if (!s2Matches[j] && s1[i] === s2[j]) {
          s1Matches[i] = true;
          s2Matches[j] = true;
          matches++;
          break;
        }
      }
    }

    if (matches === 0) return 0.0;

    let k = 0;
    let transpositions = 0;
    for (let i = 0; i < l1; i++) {
      if (!s1Matches[i]) continue;
      while (!s2Matches[k]) k++;
      if (s1[i] !== s2[k]) transpositions++;
      k++;
    }

    const m = matches;
    const t = transpositions / 2;
    return (m / l1 + m / l2 + (m - t) / m) / 3;
  }
}
