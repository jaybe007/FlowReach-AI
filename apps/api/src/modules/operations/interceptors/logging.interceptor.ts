import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import * as crypto from 'crypto';

@Injectable()
export class StructuredLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const http = context.switchToHttp();
    const req = http.getRequest();
    const res = http.getResponse();

    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] || `req_${crypto.randomBytes(8).toString('hex')}`;
    const traceId = req.headers['x-trace-id'] || `trc_${crypto.randomBytes(12).toString('hex')}`;

    // Set correlation headers on outgoing response
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Trace-Id', traceId);

    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || 'unknown';
    const tenantId = req.tenantId || req.user?.organisationId || null;

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startTime;
          const statusCode = res.statusCode;

          const logPayload = {
            timestamp: new Date().toISOString(),
            level: 'INFO',
            service: 'flowreach-api',
            environment: process.env.NODE_ENV || 'development',
            requestId,
            traceId,
            tenantId,
            method,
            path: originalUrl,
            statusCode,
            durationMs,
            ip,
            userAgent,
          };

          this.logger.log(JSON.stringify(logPayload));
        },
        error: (err: any) => {
          const durationMs = Date.now() - startTime;
          const statusCode = err.status || 500;

          const errorPayload = {
            timestamp: new Date().toISOString(),
            level: 'ERROR',
            service: 'flowreach-api',
            environment: process.env.NODE_ENV || 'development',
            requestId,
            traceId,
            tenantId,
            method,
            path: originalUrl,
            statusCode,
            durationMs,
            ip,
            userAgent,
            errorMessage: err.message,
            errorName: err.name,
          };

          this.logger.error(JSON.stringify(errorPayload));
        },
      }),
    );
  }
}
