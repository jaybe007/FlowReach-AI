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
    const rawPrisma: any = {
      $connect: jest.fn().mockResolvedValue(true),
      $disconnect: jest.fn().mockResolvedValue(true),
      $queryRaw: jest.fn().mockResolvedValue([{ '1': 1 }]),
      $transaction: jest.fn((callback) => {
        if (typeof callback === 'function') {
          return callback(prisma);
        }
        return Promise.all(callback);
      }),
    };

    prisma = new Proxy(rawPrisma, {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        if (prop.startsWith('$')) return jest.fn().mockResolvedValue([]);
        target[prop] = new Proxy({}, {
          get(_m, method: string) {
            return jest.fn().mockImplementation((args: any) => {
              if (method === 'findMany') return Promise.resolve([]);
              if (method === 'count') return Promise.resolve(0);
              if (method === 'createMany') return Promise.resolve({ count: 0 });
              return Promise.resolve({ id: 'mock-id', ...(args?.data || {}) });
            });
          },
        });
        return target[prop];
      },
    });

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
