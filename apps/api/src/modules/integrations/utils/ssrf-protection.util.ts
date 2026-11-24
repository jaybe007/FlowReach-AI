import { BadRequestException } from '@nestjs/common';
import * as dns from 'dns';
import { promisify } from 'util';
import * as url from 'url';

const lookupAsync = promisify(dns.lookup);

/**
 * Checks whether an IPv4 address is in a private, reserved, or loopback range.
 */
function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // malformed, reject
  }

  const [b0, b1] = parts;

  // 127.0.0.0/8 (Loopback)
  if (b0 === 127) return true;
  // 10.0.0.0/8 (Private RFC 1918)
  if (b0 === 10) return true;
  // 172.16.0.0/12 (Private RFC 1918: 172.16.0.0 – 172.31.255.255)
  if (b0 === 172 && b1 >= 16 && b1 <= 31) return true;
  // 192.168.0.0/16 (Private RFC 1918)
  if (b0 === 192 && b1 === 168) return true;
  // 169.254.0.0/16 (Link-Local & Cloud Metadata e.g. 169.254.169.254)
  if (b0 === 169 && b1 === 254) return true;
  // 0.0.0.0/8 (Current network)
  if (b0 === 0) return true;

  return false;
}

/**
 * Checks whether an IPv6 address is in a private, loopback, or unique local range.
 */
function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  // ::1 (Loopback)
  if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1') return true;
  // fc00::/7 (Unique local address)
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  // fe80::/10 (Link-local)
  if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) return true;

  return false;
}

/**
 * Validates a target destination URL against Server-Side Request Forgery (SSRF).
 * Blocks internal VPC hostnames, cloud metadata endpoints, loopback, and private IPs.
 */
export async function validateDestinationUrl(targetUrl: string): Promise<string> {
  let parsed: url.UrlWithStringQuery;
  try {
    parsed = url.parse(targetUrl);
  } catch (err) {
    throw new BadRequestException('Invalid target URL formatting.');
  }

  // Must be HTTPS or HTTP (HTTPS strongly preferred in production)
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new BadRequestException('Target URL protocol must be https: or http:');
  }

  const hostname = parsed.hostname;
  if (!hostname) {
    throw new BadRequestException('Target URL must contain a valid hostname.');
  }

  // Block localhost or internal domain names directly
  const blockedHostnames = ['localhost', 'metadata.google.internal', 'instance-data', '169.254.169.254'];
  if (blockedHostnames.includes(hostname.toLowerCase())) {
    throw new BadRequestException('Target URL resolves to a protected or private destination.');
  }

  // Resolve hostname via DNS to verify target IP address
  try {
    const lookup = await lookupAsync(hostname);
    const resolvedIp = lookup.address;

    if (lookup.family === 4) {
      if (isPrivateIpv4(resolvedIp)) {
        throw new BadRequestException(`Target hostname resolves to private IP: ${resolvedIp}`);
      }
    } else if (lookup.family === 6) {
      if (isPrivateIpv6(resolvedIp)) {
        throw new BadRequestException(`Target hostname resolves to private IPv6: ${resolvedIp}`);
      }
    }
  } catch (err: any) {
    if (err instanceof BadRequestException) throw err;
    throw new BadRequestException(`Target hostname DNS lookup failed: ${hostname}`);
  }

  return targetUrl;
}
