import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

describe('FlowReach AI Platform API (E2E Integration)', () => {
  let app: INestApplication;
  let prisma: any;

  beforeAll(async () => {
    prisma = {
      $connect: jest.fn().mockResolvedValue(true),
      $disconnect: jest.fn().mockResolvedValue(true),
      $queryRaw: jest.fn().mockResolvedValue([{ '1': 1 }]),
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      userSession: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      organisation: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      organisationMember: {
        findUnique: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
      },
      role: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
      },
      userRole: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      emailVerificationToken: {
        create: jest.fn(),
      },
      $transaction: jest.fn((callback) => {
        if (typeof callback === 'function') {
          return callback(prisma);
        }
        return Promise.all(callback);
      }),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Check Endpoint', () => {
    it('GET /api/v1/health should return 200 OK with system status', () => {
      return request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.status).toBe('ok');
          expect(res.body.data.owner).toBe('Cloud Current International Limited');
        });
    });
  });

  describe('Protected Endpoints Security Boundary', () => {
    it('GET /api/v1/users/profile should reject unauthenticated requests with 401', () => {
      return request(app.getHttpServer())
        .get('/api/v1/users/profile')
        .expect(401)
        .expect((res) => {
          expect(res.body.success).toBe(false);
          expect(res.body.statusCode).toBe(401);
        });
    });

    it('GET /api/v1/organisations/:id should reject unauthenticated requests with 401', () => {
      return request(app.getHttpServer())
        .get('/api/v1/organisations/org-123')
        .expect(401);
    });
  });
});
