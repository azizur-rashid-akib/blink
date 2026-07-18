import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const hasRedis = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
);

const redis = hasRedis ? Redis.fromEnv() : null;

const loginLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "10 m"),
      analytics: true,
      prefix: "blink:login",
    })
  : null;

const registrationLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "1 h"),
      analytics: true,
      prefix: "blink:register",
    })
  : null;

const messageLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(120, "1 m"),
      analytics: true,
      prefix: "blink:message",
    })
  : null;

async function limit(limiter: Ratelimit | null, identifier: string) {
  if (!limiter) {
    if (process.env.NODE_ENV === "production") {
      console.error("Upstash Redis is not configured; distributed rate limiting is disabled.");
    }
    return { success: true, remaining: Number.POSITIVE_INFINITY, reset: 0 };
  }
  return limiter.limit(identifier);
}

export const rateLimitLogin = (identifier: string) => limit(loginLimiter, identifier);
export const rateLimitRegistration = (identifier: string) => limit(registrationLimiter, identifier);
export const rateLimitMessage = (identifier: string) => limit(messageLimiter, identifier);
