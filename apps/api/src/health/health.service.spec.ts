import { ServiceUnavailableException } from '@nestjs/common';
import { type PrismaService } from '../prisma/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns healthy payload when database check succeeds', async () => {
    const prismaMock = {
      checkHealth: jest.fn().mockResolvedValue(true),
    } as unknown as PrismaService;

    const service = new HealthService(prismaMock);
    const result = await service.getHealth();

    expect(result.status).toBe('ok');
    expect(result.database).toBe('up');
    expect(result.version).toBe('0.1.0');
    expect(typeof result.timestamp).toBe('string');
    expect(typeof result.uptimeSeconds).toBe('number');
  });

  it('throws ServiceUnavailableException when database check fails', async () => {
    const prismaMock = {
      checkHealth: jest.fn().mockRejectedValue(new Error('connection refused')),
    } as unknown as PrismaService;

    const service = new HealthService(prismaMock);
    await expect(service.getHealth()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
