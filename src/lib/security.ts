import { NextRequest } from 'next/server';

type RateEntry = {
  count: number;
  resetAt: number;
};

const globalStore = globalThis as unknown as {
  __bamasRateLimit?: Map<string, RateEntry>;
};

const rateLimitStore = globalStore.__bamasRateLimit ?? new Map<string, RateEntry>();
globalStore.__bamasRateLimit = rateLimitStore;

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip') || 'unknown';
}

export function checkRateLimit(
  key: string,
  limit = 20,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const existing = rateLimitStore.get(key);

  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: 0,
  };
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function validateImageFile(file: File, maxBytes = 5 * 1024 * 1024): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Unsupported image format. Allowed: JPG, PNG, WebP, GIF.';
  }
  if (file.size > maxBytes) {
    return `Image size exceeds ${(maxBytes / (1024 * 1024)).toFixed(0)}MB limit.`;
  }
  return null;
}
