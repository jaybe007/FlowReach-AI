// ==============================================================================
// FLOWREACH AI — FAIL-CLOSED 32-BYTE AES-256-GCM ENCRYPTION KEY UTILITY
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { InternalServerErrorException } from '@nestjs/common';

const REQUIRED_KEY_BYTES = 32;

/**
 * Strictly resolves and validates an AES-256-GCM master key as exact 32 bytes.
 * Accepted formats:
 *  - 64-character hexadecimal string (32 raw bytes)
 *  - Canonical base64 string decoding to 32 raw bytes (44 characters)
 *
 * Security invariants:
 *  - Fail-closed: throws InternalServerErrorException if missing or malformed.
 *  - NEVER falls back to JWT_SECRET, static seeds, or runtime-generated keys.
 *  - NEVER logs or exposes raw key material in exceptions.
 */
export function resolveValidated32ByteKey(
  envVarName: string,
  rawValue?: string | null,
): Buffer {
  if (rawValue === undefined || rawValue === null || rawValue.trim() === '') {
    throw new InternalServerErrorException(
      `${envVarName} is not configured. Set ${envVarName} to a valid 32-byte hex (64 chars) or canonical base64 (44 chars) key.`,
    );
  }

  const trimmed = rawValue.trim();
  let decoded: Buffer;

  if (/^[0-9a-fA-F]+$/.test(trimmed)) {
    if (trimmed.length % 2 !== 0) {
      throw new InternalServerErrorException(
        `Invalid ${envVarName} encoding: hexadecimal key must have an even number of characters.`,
      );
    }
    decoded = Buffer.from(trimmed, 'hex');
  } else if (/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed) && trimmed.length % 4 === 0) {
    const candidate = Buffer.from(trimmed, 'base64');
    if (candidate.toString('base64') !== trimmed) {
      throw new InternalServerErrorException(
        `Invalid ${envVarName} encoding: malformed base64 representation.`,
      );
    }
    decoded = candidate;
  } else {
    throw new InternalServerErrorException(
      `Invalid ${envVarName} encoding: key must be 64-char hex or 44-char canonical base64.`,
    );
  }

  if (decoded.length !== REQUIRED_KEY_BYTES) {
    throw new InternalServerErrorException(
      `Invalid ${envVarName} length: decoded key is ${decoded.length} bytes, expected ${REQUIRED_KEY_BYTES} bytes.`,
    );
  }

  return decoded;
}

/**
 * Non-secret posture check for runtime compliance auditing.
 */
export function inspectKeyConfiguration(
  envVarName: string,
  rawValue?: string | null,
): { envVarName: string; isConfigured: boolean; isValid: boolean; reason?: string } {
  if (rawValue === undefined || rawValue === null || rawValue.trim() === '') {
    return {
      envVarName,
      isConfigured: false,
      isValid: false,
      reason: `${envVarName} is not configured.`,
    };
  }
  try {
    resolveValidated32ByteKey(envVarName, rawValue);
    return { envVarName, isConfigured: true, isValid: true };
  } catch (err: any) {
    return {
      envVarName,
      isConfigured: true,
      isValid: false,
      reason: err?.message || `Invalid ${envVarName} configuration.`,
    };
  }
}
