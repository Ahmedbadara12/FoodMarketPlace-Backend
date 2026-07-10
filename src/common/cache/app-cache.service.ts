import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

interface MemoryCacheEntry {
  expiresAt: number;
  value: string;
}

@Injectable()
export class AppCacheService implements OnModuleDestroy {
  private readonly logger = new Logger(AppCacheService.name);
  private readonly memoryCache = new Map<string, MemoryCacheEntry>();
  private readonly redis: Redis | null;

  constructor(configService: ConfigService) {
    const redisUrl = configService.get<string>('REDIS_URL');
    this.redis = redisUrl ? new Redis(redisUrl, { lazyConnect: true, maxRetriesPerRequest: 1 }) : null;
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis?.quit().catch(() => undefined);
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = this.redis ? await this.getFromRedis(key) : this.getFromMemory(key);

    if (!raw) {
      return null;
    }

    return JSON.parse(raw) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    const raw = JSON.stringify(value);

    if (this.redis) {
      await this.redis.set(key, raw, 'EX', ttlSeconds).catch((error: unknown) => {
        this.logger.warn(`Redis cache set failed for ${key}: ${String(error)}`);
      });
      return;
    }

    this.memoryCache.set(key, {
      value: raw,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(key: string): Promise<void> {
    if (this.redis) {
      await this.redis.del(key).catch(() => undefined);
      return;
    }

    this.memoryCache.delete(key);
  }

  async deleteByPrefix(prefix: string): Promise<void> {
    if (this.redis) {
      const keys = await this.redis.keys(`${prefix}*`).catch(() => []);
      if (keys.length > 0) {
        await this.redis.del(...keys).catch(() => undefined);
      }
      return;
    }

    for (const key of this.memoryCache.keys()) {
      if (key.startsWith(prefix)) {
        this.memoryCache.delete(key);
      }
    }
  }

  private async getFromRedis(key: string): Promise<string | null> {
    return this.redis?.get(key).catch((error: unknown) => {
      this.logger.warn(`Redis cache get failed for ${key}: ${String(error)}`);
      return null;
    }) ?? null;
  }

  private getFromMemory(key: string): string | null {
    const entry = this.memoryCache.get(key);

    if (!entry) {
      return null;
    }

    if (entry.expiresAt <= Date.now()) {
      this.memoryCache.delete(key);
      return null;
    }

    return entry.value;
  }
}
