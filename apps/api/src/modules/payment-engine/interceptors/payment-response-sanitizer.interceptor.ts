// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5.1: PAYMENT RESPONSE SANITIZER INTERCEPTOR
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

const SENSITIVE_KEYS = new Set([
  'clientSecret',
  'client_secret',
  'accessCode',
  'access_code',
  'encryptedCredentials',
  'credentialIv',
  'credentialAuthTag',
  'webhookSecretEncrypted',
  'webhookIv',
  'webhookAuthTag',
  'rawCredentialsJson',
  'webhookSecret',
]);

@Injectable()
export class PaymentResponseSanitizerInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const isSuperAdmin = Boolean(user?.isSuperAdmin);

    return next.handle().pipe(
      map((data) => {
        if (!data) return data;
        return this.sanitize(data, isSuperAdmin);
      }),
    );
  }

  private sanitize(obj: any, isSuperAdmin: boolean): any {
    if (obj === null || obj === undefined) return obj;

    if (Array.isArray(obj)) {
      return obj.map((item) => this.sanitize(item, isSuperAdmin));
    }

    if (typeof obj === 'object') {
      const sanitized: Record<string, any> = {};

      for (const [key, val] of Object.entries(obj)) {
        // Strip critical gateway credentials and secrets
        if (SENSITIVE_KEYS.has(key)) {
          continue;
        }

        // Strip gatewayResponse for non-superadmin
        if (key === 'gatewayResponse' && !isSuperAdmin) {
          sanitized[key] = { status: 'sanitized_for_security' };
          continue;
        }

        // Redact authorizationUrl if transaction is completed
        if (
          key === 'authorizationUrl' &&
          (obj.status === 'SUCCEEDED' || obj.status === 'REFUNDED' || obj.status === 'CANCELLED')
        ) {
          sanitized[key] = null;
          continue;
        }

        sanitized[key] = this.sanitize(val, isSuperAdmin);
      }

      return sanitized;
    }

    return obj;
  }
}
