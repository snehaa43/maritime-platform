import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { type NextFunction, type Response } from 'express';
import request from 'supertest';
import { type App } from 'supertest/types';
import { configureAppPipeline } from '../src/app-bootstrap';
import { HealthModule } from '../src/health/health.module';
import {
  RequestIdMiddleware,
  type RequestWithId,
} from '../src/common/middleware/request-id.middleware';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('HealthController (e2e)', () => {
  let app: INestApplication<App>;
  let checkHealthMock: jest.Mock<Promise<boolean>, []>;

  beforeEach(async () => {
    checkHealthMock = jest.fn<Promise<boolean>, []>().mockResolvedValue(true);

    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, HealthModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        checkHealth: checkHealthMock,
      })
      .compile();

    app = moduleRef.createNestApplication();
    const requestIdMiddleware = new RequestIdMiddleware();
    app.use((req: RequestWithId, res: Response, next: NextFunction) => {
      requestIdMiddleware.use(req, res, next);
    });
    configureAppPipeline(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /health returns 200 with standard success envelope', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    const body = response.body as {
      success: boolean;
      data: { status: string; database: string };
      meta: { requestId: string; timestamp: string };
    };

    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
    expect(body.data.database).toBe('up');
    expect(body.meta.requestId).toBeTruthy();
    expect(checkHealthMock).toHaveBeenCalledTimes(1);
  });

  it('GET /v1/health returns 200 with standard success envelope', async () => {
    const response = await request(app.getHttpServer()).get('/v1/health').expect(200);
    const body = response.body as {
      success: boolean;
      data: { status: string; database: string };
    };

    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
    expect(body.data.database).toBe('up');
  });

  it('GET /v1/health returns 503 error envelope when database check fails', async () => {
    checkHealthMock.mockRejectedValueOnce(new Error('db offline'));

    const response = await request(app.getHttpServer()).get('/v1/health').expect(503);
    const body = response.body as {
      success: boolean;
      error: { statusCode: number; code: string; message: string };
    };

    expect(body.success).toBe(false);
    expect(body.error.statusCode).toBe(503);
    expect(body.error.code).toBe('DATABASE_UNAVAILABLE');
  });
});
