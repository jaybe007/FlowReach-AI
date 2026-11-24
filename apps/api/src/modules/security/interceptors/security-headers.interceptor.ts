import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Response } from 'express';

@Injectable()
export class SecurityHeadersInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpContext = context.switchToHttp();
    const response = httpContext.getResponse<Response>();

    if (response && typeof response.setHeader === 'function') {
      // 1. Prevent Clickjacking
      response.setHeader('X-Frame-Options', 'DENY');

      // 2. Prevent MIME Sniffing
      response.setHeader('X-Content-Type-Options', 'nosniff');

      // 3. Strict Transport Security (HSTS) - 1 year with subdomains and preload
      response.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains; preload',
      );

      // 4. Content Security Policy (CSP)
      response.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https:; frame-ancestors 'none';",
      );

      // 5. Referrer Policy
      response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

      // 6. Restrictive Permissions Policy (disable hardware features by default)
      response.setHeader(
        'Permissions-Policy',
        'camera=(), microphone=(), geolocation=(), payment=()',
      );

      // 7. XSS Protection
      response.setHeader('X-XSS-Protection', '1; mode=block');

      // 8. Remove fingerprinting headers if set by Express
      if (typeof response.removeHeader === 'function') {
        response.removeHeader('X-Powered-By');
      }
    }

    return next.handle();
  }
}
