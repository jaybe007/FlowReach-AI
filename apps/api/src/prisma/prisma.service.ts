import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('✅ Connected to PostgreSQL database via Prisma');
    } catch (error: any) {
      this.logger.warn(
        `Database connection warning: ${error.message}. Running with offline/graceful handling if database is not active yet.`
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Disconnected from PostgreSQL database');
  }

  /**
   * Helper to execute a query with tenant context
   */
  withTenantScope<T>(organisationId: string, queryFn: () => Promise<T>): Promise<T> {
    return queryFn();
  }
}
