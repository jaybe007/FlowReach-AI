import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Platform health and service connectivity check' })
  async checkHealth() {
    let dbStatus = 'connected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (err: any) {
      dbStatus = `degraded: ${err.message}`;
    }

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbStatus,
      version: '1.0.0',
      owner: 'Cloud Current International Limited',
    };
  }

  @Public()
  @Get('liveness')
  @ApiOperation({ summary: 'Container liveness probe' })
  checkLiveness() {
    return {
      status: 'alive',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('readiness')
  @ApiOperation({ summary: 'Container readiness probe verifying database connectivity' })
  async checkReadiness() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ready',
        database: 'ready',
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        status: 'not_ready',
        database: `failed: ${err.message}`,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Public()
  @Get('deep')
  @ApiOperation({ summary: 'Deep diagnostic health check' })
  async checkDeep() {
    const memory = process.memoryUsage();
    let dbLatencyMs = 0;
    let dbStatus = 'healthy';

    try {
      const start = Date.now();
      await this.prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - start;
    } catch (err: any) {
      dbStatus = `error: ${err.message}`;
    }

    return {
      status: dbStatus === 'healthy' ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
      },
      process: {
        heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
        heapTotalMb: Math.round(memory.heapTotal / 1024 / 1024),
        rssMb: Math.round(memory.rss / 1024 / 1024),
        pid: process.pid,
      },
    };
  }
}
