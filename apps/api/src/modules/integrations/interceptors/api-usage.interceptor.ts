import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ApiUsageMeterService } from '../services/api-usage-meter.service';

@Injectable()
export class ApiUsageInterceptor implements NestInterceptor {
  constructor(private readonly apiUsageMeter: ApiUsageMeterService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = Date.now();
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logMetric(request, response.statusCode, Date.now() - start);
        },
        error: (err) => {
          const status = err.status || 500;
          this.logMetric(request, status, Date.now() - start);
        },
      }),
    );
  }

  private logMetric(request: any, statusCode: number, latencyMs: number) {
    if (!request.tenantId) return; // Only log authenticated API calls

    const ip =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      request.ip ||
      request.socket?.remoteAddress;

    const userAgent = request.headers['user-agent'] as string;

    this.apiUsageMeter.recordUsage({
      organisationId: request.tenantId,
      apiKeyId: request.apiKeyId || null,
      oauthClientId: request.oauthClientId || null,
      endpoint: request.route?.path || request.url,
      httpMethod: request.method,
      statusCode,
      latencyMs,
      ipAddress: ip,
      userAgent,
    });
  }
}
