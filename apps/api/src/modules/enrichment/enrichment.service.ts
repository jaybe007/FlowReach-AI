import { Injectable, Logger } from '@nestjs/common';
import * as dns from 'dns';
import { PrismaService } from '../../prisma/prisma.service';

export interface EnrichmentResult {
  isWebsiteOnline: boolean;
  httpStatus?: number;
  finalUrl?: string;
  metaTitle?: string;
  metaDescription?: string;
  emails: string[];
  phones: string[];
  socialLinks: Record<string, string>;
  hasValidMxRecords: boolean;
  securityNotice?: string;
}

@Injectable()
export class EnrichmentService {
  private readonly logger = new Logger(EnrichmentService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Enriches a business profile using safe HTTP fetching, SSRF filtering, and DNS resolution
   */
  async enrichWebsite(
    businessProfileId: string,
    websiteUrl?: string | null,
  ): Promise<EnrichmentResult> {
    if (!websiteUrl || !websiteUrl.trim()) {
      return {
        isWebsiteOnline: false,
        emails: [],
        phones: [],
        socialLinks: {},
        hasValidMxRecords: false,
      };
    }

    const cleanUrl = this.normalizeUrl(websiteUrl);
    if (!cleanUrl) {
      return {
        isWebsiteOnline: false,
        emails: [],
        phones: [],
        socialLinks: {},
        hasValidMxRecords: false,
        securityNotice: 'Invalid URL format',
      };
    }

    // SSRF Check: Validate hostname and resolved IP address
    const ssrfCheck = await this.verifySsrfSafe(cleanUrl);
    if (!ssrfCheck.safe) {
      this.logger.warn(
        `SSRF Protection blocked request to ${cleanUrl}: ${ssrfCheck.reason}`,
      );
      return {
        isWebsiteOnline: false,
        emails: [],
        phones: [],
        socialLinks: {},
        hasValidMxRecords: false,
        securityNotice: `Blocked by SSRF filter: ${ssrfCheck.reason}`,
      };
    }

    const parsedUrl = new URL(cleanUrl);
    const domain = parsedUrl.hostname;

    // Check MX records asynchronously
    const hasValidMxRecords = await this.checkMxRecords(domain);

    let html = '';
    let httpStatus = 0;
    let finalUrl = cleanUrl;
    let isWebsiteOnline = false;

    try {
      const response = await fetch(cleanUrl, {
        method: 'GET',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) FlowReachAI Business Verification/1.0',
          Accept:
            'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(8000), // Strict 8s timeout
      });

      httpStatus = response.status;
      finalUrl = response.url;
      isWebsiteOnline = response.ok;

      if (response.ok) {
        // Read at most 100KB of HTML to extract metadata efficiently
        const text = await response.text();
        html = text.slice(0, 100000);
      }
    } catch (err: any) {
      this.logger.debug(
        `Could not fetch website ${cleanUrl} (${err.message})`,
      );
    }

    // Extract intelligence from HTML
    const metaTitle = this.extractMetaTag(html, 'title');
    const metaDescription =
      this.extractMetaTag(html, 'description') ||
      this.extractMetaTag(html, 'og:description');
    const emails = this.extractEmails(html);
    const phones = this.extractPhones(html);
    const socialLinks = this.extractSocialLinks(html);

    const enrichmentResult: EnrichmentResult = {
      isWebsiteOnline,
      httpStatus: httpStatus || undefined,
      finalUrl,
      metaTitle,
      metaDescription,
      emails,
      phones,
      socialLinks,
      hasValidMxRecords,
    };

    // Store enrichment record in DB
    if (businessProfileId) {
      try {
        await this.prisma.businessEnrichmentRecord.create({
          data: {
            businessProfileId,
            domainChecked: domain,
            domainStatus: isWebsiteOnline ? 'active' : 'unreachable',
            hasMxRecords: hasValidMxRecords,
            mxHostnames: [],
            extractedEmails: emails,
            extractedPhones: phones,
            contactPageUrl: finalUrl,
            ssrfPassed: true,
          },
        });

        // Update profile if public email or phone found
        await this.prisma.businessProfile.update({
          where: { id: businessProfileId },
          data: {
            isEnriched: true,
            publicEmail: emails[0] || undefined,
            socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : undefined,
          },
        });
      } catch (e: any) {
        this.logger.warn(
          `Could not persist enrichment record for ${businessProfileId}: ${e.message}`,
        );
      }
    }

    return enrichmentResult;
  }

  private normalizeUrl(url: string): string | null {
    try {
      let trimmed = url.trim();
      if (!/^https?:\/\//i.test(trimmed)) {
        trimmed = `https://${trimmed}`;
      }
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return parsed.toString();
    } catch {
      return null;
    }
  }

  /**
   * SSRF Protection: Blocks private IPs, link-local, loopbacks, and cloud metadata services
   */
  async verifySsrfSafe(
    targetUrl: string,
  ): Promise<{ safe: boolean; reason?: string }> {
    try {
      const parsed = new URL(targetUrl);
      const hostname = parsed.hostname;

      // Disallow localhost names
      if (
        hostname === 'localhost' ||
        hostname.endsWith('.localhost') ||
        hostname.endsWith('.local') ||
        hostname.endsWith('.internal')
      ) {
        return { safe: false, reason: 'Localhost/internal hostname forbidden' };
      }

      // DNS lookup to resolve IPv4/IPv6
      const addresses = await dns.promises.lookup(hostname, { all: true });
      if (!addresses || addresses.length === 0) {
        return { safe: false, reason: 'DNS resolution returned no addresses' };
      }

      for (const addr of addresses) {
        const ip = addr.address;
        if (this.isPrivateOrReservedIp(ip)) {
          return {
            safe: false,
            reason: `Resolved IP (${ip}) is a private/reserved address (SSRF blocked)`,
          };
        }
      }

      return { safe: true };
    } catch (err: any) {
      return { safe: false, reason: `DNS lookup failed: ${err.message}` };
    }
  }

  private isPrivateOrReservedIp(ip: string): boolean {
    // IPv4 checks
    if (ip.includes('.')) {
      const parts = ip.split('.').map((p) => parseInt(p, 10));
      if (parts.length !== 4) return true;

      // 127.0.0.0/8 (Loopback)
      if (parts[0] === 127) return true;
      // 10.0.0.0/8 (Private)
      if (parts[0] === 10) return true;
      // 172.16.0.0/12 (Private)
      if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
      // 192.168.0.0/16 (Private)
      if (parts[0] === 192 && parts[1] === 168) return true;
      // 169.254.0.0/16 (Link-Local & Cloud Metadata e.g. AWS 169.254.169.254)
      if (parts[0] === 169 && parts[1] === 254) return true;
      // 0.0.0.0/8
      if (parts[0] === 0) return true;
    }

    // IPv6 checks
    if (ip === '::1' || ip === '::' || ip.startsWith('fc00:') || ip.startsWith('fe80:')) {
      return true;
    }

    return false;
  }

  private async checkMxRecords(domain: string): Promise<boolean> {
    try {
      const records = await dns.promises.resolveMx(domain);
      return Array.isArray(records) && records.length > 0;
    } catch {
      return false;
    }
  }

  private extractMetaTag(html: string, name: string): string | undefined {
    if (!html) return undefined;

    if (name === 'title') {
      const titleMatch = /<title[^>]*>([^<]+)<\/title>/i.exec(html);
      return titleMatch ? titleMatch[1].trim() : undefined;
    }

    const regex = new RegExp(
      `<meta\\s+(?:name|property)=["'](?:.*:)?${name}["']\\s+content=["']([^"']*)["']`,
      'i',
    );
    const match = regex.exec(html);
    if (match) return match[1].trim();

    const reverseRegex = new RegExp(
      `<meta\\s+content=["']([^"']*)["']\\s+(?:name|property)=["'](?:.*:)?${name}["']`,
      'i',
    );
    const reverseMatch = reverseRegex.exec(html);
    return reverseMatch ? reverseMatch[1].trim() : undefined;
  }

  private extractEmails(html: string): string[] {
    if (!html) return [];
    const emailRegex =
      /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
    const matches = html.match(emailRegex) || [];

    const filtered = matches.filter((e) => {
      const lower = e.toLowerCase();
      return (
        !lower.endsWith('.png') &&
        !lower.endsWith('.jpg') &&
        !lower.endsWith('.webp') &&
        !lower.includes('sentry') &&
        !lower.includes('example.com') &&
        !lower.includes('wixpress.com')
      );
    });

    return Array.from(new Set(filtered)).slice(0, 5);
  }

  private extractPhones(html: string): string[] {
    if (!html) return [];
    // Match common international phone formats
    const phoneRegex = /(?:\+?\d{1,4}[ -]?)?\(?\d{2,5}\)?[ -]?\d{3,4}[ -]?\d{3,4}/g;
    const matches = html.match(phoneRegex) || [];
    const cleanPhones = matches
      .map((p) => p.trim())
      .filter((p) => p.replace(/\D/g, '').length >= 8 && p.replace(/\D/g, '').length <= 15);

    return Array.from(new Set(cleanPhones)).slice(0, 3);
  }

  private extractSocialLinks(html: string): Record<string, string> {
    if (!html) return {};
    const links: Record<string, string> = {};

    const platforms: Record<string, RegExp> = {
      linkedin: /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9_-]+/i,
      twitter: /https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+/i,
      facebook: /https?:\/\/(?:www\.)?facebook\.com\/[a-zA-Z0-9_.-]+/i,
      instagram: /https?:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9_.-]+/i,
      youtube: /https?:\/\/(?:www\.)?youtube\.com\/(?:@[a-zA-Z0-9_-]+|channel\/[a-zA-Z0-9_-]+)/i,
    };

    for (const [platform, regex] of Object.entries(platforms)) {
      const match = html.match(regex);
      if (match) {
        links[platform] = match[0];
      }
    }

    return links;
  }
}
