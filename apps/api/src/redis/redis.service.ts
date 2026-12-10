import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const FIXED_WINDOW_LUA = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
return { current, ttl }
`;

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor(configService: ConfigService) {
    const redisUrl = configService.getOrThrow<string>('REDIS_URL');
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false,
    });
    this.client.on('error', (error: Error) => {
      this.logger.error(`Redis connection error: ${error.message}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  /**
   * Atomically increments a fixed-window counter in Redis and returns limit status.
   */
  async consumeRateLimit(
    key: string,
    maxRequests: number,
    windowMs: number,
  ): Promise<RateLimitResult> {
    const result = (await this.client.eval(FIXED_WINDOW_LUA, 1, key, String(windowMs))) as [
      number,
      number,
    ];
    const count = Number(result[0] ?? 1);
    const ttlMs = Math.max(0, Number(result[1] ?? windowMs));

    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      retryAfterSeconds: Math.max(1, Math.ceil(ttlMs / 1000)),
    };
  }

  /**
   * Atomically acquires a cooldown key using SET NX PX.
   * Returns 0 if acquired, or remaining cooldown seconds if already active.
   */
  async acquireCooldown(key: string, cooldownMs: number): Promise<number> {
    const setResult = await this.client.set(key, '1', 'PX', cooldownMs, 'NX');
    if (setResult === 'OK') {
      return 0;
    }
    const ttlMs = await this.client.pttl(key);
    return Math.max(1, Math.ceil(Math.max(0, ttlMs) / 1000));
  }

  async setWithTtl(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.client.set(key, value, 'EX', ttlSeconds);
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async getTtlSeconds(key: string): Promise<number> {
    return this.client.ttl(key);
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  /**
   * Acquires a short distributed lock (e.g. for provider authToken refresh).
   */
  async acquireLock(key: string, ttlMs: number): Promise<boolean> {
    const result = await this.client.set(key, '1', 'PX', ttlMs, 'NX');
    return result === 'OK';
  }
}
