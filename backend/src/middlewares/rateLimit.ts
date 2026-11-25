import type { MiddlewareHandler } from "hono";
import type { Bindings } from "../db";
import { getKv, getTrustedClientIp } from "../utils/auth";

interface RateRecord {
  count: number;
  resetAt: number;
}

const MAX_MEMORY_ENTRIES = 5000;
const memoryStore = new Map<string, RateRecord>();

const cleanupMemoryStore = (now: number) => {
  for (const [key, record] of memoryStore.entries()) {
    if (record.resetAt <= now) {
      memoryStore.delete(key);
    }
  }
  if (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    const excess = memoryStore.size - MAX_MEMORY_ENTRIES + 1;
    let removed = 0;
    for (const key of memoryStore.keys()) {
      memoryStore.delete(key);
      removed++;
      if (removed >= excess) break;
    }
  }
};

/**
 * 消费一次频率配额（优先使用 Cloudflare KV，无 KV 时降级为受限内存计数）
 */
export const consumeRateQuota = async (
  kv: KVNamespace | undefined,
  key: string,
  windowSeconds: number,
  max: number
): Promise<{ isAllowed: boolean; current: number; retryAfterSeconds: number }> => {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  if (kv) {
    try {
      const raw = await kv.get<RateRecord>(key, "json");
      let record: RateRecord;
      if (!raw || raw.resetAt <= now) {
        record = { count: 1, resetAt: now + windowMs };
      } else if (raw.count >= max) {
        return {
          isAllowed: false,
          current: raw.count,
          retryAfterSeconds: Math.max(1, Math.ceil((raw.resetAt - now) / 1000))
        };
      } else {
        record = { count: raw.count + 1, resetAt: raw.resetAt };
      }

      const ttlSeconds = Math.max(60, Math.ceil((record.resetAt - now) / 1000));
      await kv.put(key, JSON.stringify(record), { expirationTtl: ttlSeconds });

      return {
        isAllowed: true,
        current: record.count,
        retryAfterSeconds: 0
      };
    } catch (error) {
      console.error("KV 限流读写异常，降级内存限流:", error);
    }
  }

  cleanupMemoryStore(now);
  const existing = memoryStore.get(key);
  if (!existing || existing.resetAt <= now) {
    memoryStore.set(key, { count: 1, resetAt: now + windowMs });
    return { isAllowed: true, current: 1, retryAfterSeconds: 0 };
  }

  if (existing.count >= max) {
    return {
      isAllowed: false,
      current: existing.count,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000))
    };
  }

  existing.count += 1;
  return { isAllowed: true, current: existing.count, retryAfterSeconds: 0 };
};

export interface RateLimitRule {
  prefix: string;
  windowSeconds: number;
  max: number;
  message?: string;
}

/**
 * 基于客户端 IP 的接口限流中间件（支持单路由叠加多条时间窗口规则）
 */
export const createRateLimit = (
  rules: RateLimitRule | RateLimitRule[]
): MiddlewareHandler<{ Bindings: Bindings }> => {
  const ruleList = Array.isArray(rules) ? rules : [rules];

  return async (c, next) => {
    const clientIp = getTrustedClientIp(c);
    const kv = getKv(c.env);

    for (const rule of ruleList) {
      const key = `rl:${rule.prefix}:${clientIp}`;
      const result = await consumeRateQuota(kv, key, rule.windowSeconds, rule.max);
      if (!result.isAllowed) {
        c.header("Retry-After", String(result.retryAfterSeconds));
        return c.json(
          {
            code: 429,
            message: rule.message ?? "请求过于频繁，请稍后再试",
            data: null
          },
          429
        );
      }
    }

    await next();
    return;
  };
};
