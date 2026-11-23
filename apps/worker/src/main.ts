import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { WorkerModule } from './worker.module';

async function bootstrap() {
  const logger = new Logger('FlowReachWorker');
  const app = await NestFactory.createApplicationContext(WorkerModule);

  logger.log('⚙️ FlowReach AI Background Worker Service initialized');
  logger.log('Listening to queues: email.queue, audit.queue...');

  // Keep alive
  process.on('SIGTERM', async () => {
    logger.log('Shutting down background workers gracefully...');
    await app.close();
    process.exit(0);
  });
}

bootstrap();
