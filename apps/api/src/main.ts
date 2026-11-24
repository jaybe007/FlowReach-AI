import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { SecurityHeadersInterceptor } from './modules/security/interceptors/security-headers.interceptor';

async function bootstrap() {
  const logger = new Logger('FlowReachBootstrap');
  const app = await NestFactory.create(AppModule);

  // 1. CORS Configuration
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : ['http://localhost:5173'];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Accept,Authorization,X-Tenant-Id,X-Request-Id',
  });

  // 2. Global URI Prefix
  app.setGlobalPrefix('api/v1');

  // 3. Global Exception Filter & Security/Transform Interceptors
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(
    new TransformInterceptor(),
    new SecurityHeadersInterceptor(),
  );

  // 4. Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // 5. Swagger / OpenAPI Documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('FlowReach AI Enterprise API')
    .setDescription(
      'REST API endpoints for FlowReach AI SaaS platform.\nOwned and Commercially Operated by Cloud Current International Limited.\nTagline: Discover. Connect. Automate. Grow.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  // 6. Start Server
  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`🚀 FlowReach AI API Server running at http://localhost:${port}/api/v1`);
  logger.log(`📚 Swagger Documentation active at http://localhost:${port}/api/docs`);
}

bootstrap();
