// Central security configuration: JWT secret, CORS origins and a small in-memory rate limiter.

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  'alaap_super_secret_session_key_987654321_jwt',
  'your_super_secret_jwt_key_change_in_production'
]);

/**
 * Returns the JWT signing secret. Read lazily because dotenv is loaded after ES module imports resolve.
 * There is deliberately no fallback: a known default secret lets anyone forge a Root token.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Add a long random value to backend/.env.');
  }
  return secret;
}

/** Call once at startup, after dotenv.config(). Exits when the server cannot run safely. */
export function assertSecurityConfig() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('FATAL: JWT_SECRET is not set. Add a long random value to backend/.env, e.g.');
    console.error('  JWT_SECRET=$(node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))")');
    process.exit(1);
  }
  if (KNOWN_PLACEHOLDER_SECRETS.has(secret)) {
    console.warn('WARNING: JWT_SECRET is a publicly known placeholder value. Replace it with a long random value.');
  }
}

/**
 * Allowed cross-origin callers, from CORS_ORIGIN (comma-separated). Empty means same-origin only,
 * which is how Alaap is served in both dev (Vite proxy) and production (Nginx / Express static).
 */
export function getAllowedOrigins() {
  return String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);
}

/**
 * Small fixed-window failure counter. Only failed attempts count, so normal use is never throttled.
 */
export function createFailureLimiter({ windowMs, max }) {
  const buckets = new Map(); // key -> { count, resetAt }

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }, Math.max(60 * 1000, windowMs));
  sweep.unref?.();

  return {
    /** Seconds until the key may retry, or 0 when it is not limited. */
    retryAfterSec(key) {
      const bucket = buckets.get(key);
      if (!bucket) return 0;
      const now = Date.now();
      if (bucket.resetAt <= now) {
        buckets.delete(key);
        return 0;
      }
      return bucket.count >= max ? Math.ceil((bucket.resetAt - now) / 1000) : 0;
    },
    recordFailure(key) {
      const now = Date.now();
      const bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
      } else {
        bucket.count += 1;
      }
    },
    reset(key) {
      buckets.delete(key);
    }
  };
}

export function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
