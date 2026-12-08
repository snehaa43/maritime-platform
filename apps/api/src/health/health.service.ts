import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { type HealthStatusDto } from './dto/health-response.dto';

@Injectable()
export class HealthService {
  constructor(private readonly prismaService: PrismaService) {}

  async getHealth(): Promise<HealthStatusDto> {
    try {
      await this.prismaService.checkHealth();
    } catch {
      throw new ServiceUnavailableException({
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database connectivity check failed',
        details: { database: 'down' },
      });
    }

    return {
      status: 'ok',
      database: 'up',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Number(process.uptime().toFixed(2)),
    };
  }
}
