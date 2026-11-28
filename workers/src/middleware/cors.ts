// CORS Middleware for Cloudflare Workers

import type { Context, Next } from 'hono';

// Allowed origins - configure for production
const ALLOWED_ORIGINS = [
  'http://localhost:8081',
  'http://localhost:19000',
  'http://localhost:19001',
  'http://localhost:19002',
  'http://localhost:19003',
  'http://localhost:19004',
  'http://localhost:19005',
  'http://localhost:19006',
  'exp://localhost:8081',
  // Add your production domains here
  // 'https://your-app.com',
  // 'https://your-app.pages.dev',
];

const ALLOWED_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'];
const ALLOWED_HEADERS = [
  'Content-Type',
  'Authorization',
  'X-Requested-With',
  'Accept',
  'Origin',
];

export function corsMiddleware() {
  return async (c: Context, next: Next) => {
    const origin = c.req.header('Origin') || '';

    // Check if origin is allowed
    const isAllowedOrigin = ALLOWED_ORIGINS.some((allowed) => {
      if (allowed.includes('*')) return true;
      return origin === allowed || origin.startsWith(allowed.replace('*', ''));
    });

    // For development, allow any localhost origin
    const isLocalhost = origin.startsWith('http://localhost:') || origin.startsWith('exp://localhost:');

    const allowOrigin = isAllowedOrigin || isLocalhost ? origin : ALLOWED_ORIGINS[0];

    // Set CORS headers
    c.header('Access-Control-Allow-Origin', allowOrigin);
    c.header('Access-Control-Allow-Methods', ALLOWED_METHODS.join(', '));
    c.header('Access-Control-Allow-Headers', ALLOWED_HEADERS.join(', '));
    c.header('Access-Control-Allow-Credentials', 'true');
    c.header('Access-Control-Max-Age', '86400'); // 24 hours

    // Handle preflight requests
    if (c.req.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }

    await next();
  };
}

// Security headers middleware
export function securityHeadersMiddleware() {
  return async (c: Context, next: Next) => {
    // Security headers
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('X-XSS-Protection', '1; mode=block');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    // CSP for API endpoints (restrictive)
    c.header(
      'Content-Security-Policy',
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    );

    await next();
  };
}

// Request ID middleware for tracing
export function requestIdMiddleware() {
  return async (c: Context, next: Next) => {
    const requestId = c.req.header('X-Request-ID') || crypto.randomUUID();
    c.header('X-Request-ID', requestId);
    c.set('requestId', requestId);
    await next();
  };
}

// Rate limiting middleware (basic in-memory, use KV for production)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function rateLimitMiddleware(options: {
  maxRequests: number;
  windowMs: number;
  keyPrefix?: string;
} = { maxRequests: 100, windowMs: 60000 }) {
  const { maxRequests, windowMs, keyPrefix = 'api' } = options;

  return async (c: Context, next: Next) => {
    const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'unknown';
    const key = `${keyPrefix}:${ip}`;

    const now = Date.now();
    const record = rateLimitMap.get(key);

    if (!record || now > record.resetAt) {
      rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    } else if (record.count >= maxRequests) {
      const retryAfter = Math.ceil((record.resetAt - now) / 1000);
      c.header('Retry-After', String(retryAfter));
      c.header('X-RateLimit-Limit', String(maxRequests));
      c.header('X-RateLimit-Remaining', '0');
      c.header('X-RateLimit-Reset', String(Math.ceil(record.resetAt / 1000)));
      return c.json(
        {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests. Please try again later.',
            details: { retryAfter },
          },
        },
        429
      );
    } else {
      record.count++;
    }

    const remaining = Math.max(0, maxRequests - (rateLimitMap.get(key)?.count || 0));
    c.header('X-RateLimit-Limit', String(maxRequests));
    c.header('X-RateLimit-Remaining', String(remaining));
    c.header('X-RateLimit-Reset', String(Math.ceil((rateLimitMap.get(key)?.resetAt || now) / 1000)));

    await next();
  };
}

// Cleanup old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitMap.entries()) {
    if (now > record.resetAt) {
      rateLimitMap.delete(key);
    }
  }
}, 60000); // Every minute