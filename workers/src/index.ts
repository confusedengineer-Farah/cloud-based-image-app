// Main Worker Entry Point

import { Hono } from 'hono';
import { corsMiddleware, securityHeadersMiddleware, requestIdMiddleware, rateLimitMiddleware } from './middleware/cors';
import { authRoutes } from './routes/auth';
import { groupsRoutes } from './routes/groups';
import { invitationsRoutes } from './routes/invitations';
import { membersRoutes } from './routes/members';
import { photosRoutes } from './routes/photos';
import { albumsRoutes } from './routes/albums';
import { storageRoutes } from './routes/storage';
import { sendError } from './utils/response';
import { AppError } from './utils/errors';
import type { R2Bucket } from '@cloudflare/workers-types';

// Define environment bindings
interface Env {
  R2_BUCKET: R2Bucket;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  R2_ACCOUNT_ID: string;
  R2_ACCESS_KEY_ID: string;
  R2_SECRET_ACCESS_KEY: string;
  R2_BUCKET_NAME: string;
  ENVIRONMENT: 'development' | 'production' | 'staging';
}

// Create main app
const app = new Hono<{ Bindings: Env }>();

// Global middleware
app.use('*', requestIdMiddleware());
app.use('*', securityHeadersMiddleware());
app.use('*', corsMiddleware());
app.use('*', rateLimitMiddleware({ maxRequests: 200, windowMs: 60000 })); // 200 req/min

// Health check endpoint (no auth required)
app.get('/health', (c) => {
  return c.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: c.env.ENVIRONMENT || 'development',
  });
});

// API v1 routes
const apiV1 = new Hono<{ Bindings: Env }>();

apiV1.route('/auth', authRoutes);
apiV1.route('/groups', groupsRoutes);
apiV1.route('/', invitationsRoutes); // Invitations have groupId in path
apiV1.route('/', membersRoutes); // Members have groupId in path
apiV1.route('/', photosRoutes); // Photos have groupId in path
apiV1.route('/', albumsRoutes); // Albums have groupId in path
apiV1.route('/', storageRoutes); // Storage has groupId in path

app.route('/api/v1', apiV1);

// 404 handler
app.notFound((c) => {
  return sendError(c, 'NOT_FOUND', 'Endpoint not found', 404);
});

// Global error handler
app.onError((error, c) => {
  console.error('[Worker Error]', error);

  if (error instanceof AppError) {
    return sendError(c, error.code, error.message, error.statusCode, error.details);
  }

  // Handle Zod validation errors
  if (error instanceof Error && error.name === 'ZodError') {
    return sendError(c, 'VALIDATION_ERROR', 'Invalid request data', 400, {
      issues: (error as any).issues,
    });
  }

  // Handle Firebase Admin errors
  if (error instanceof Error) {
    if (error.message.includes('permission-denied') || error.message.includes('PERMISSION_DENIED')) {
      return sendError(c, 'AUTHORIZATION_ERROR', 'Insufficient permissions', 403);
    }
    if (error.message.includes('unauthenticated') || error.message.includes('UNAUTHENTICATED')) {
      return sendError(c, 'AUTHENTICATION_ERROR', 'Authentication required', 401);
    }
    if (error.message.includes('not-found') || error.message.includes('NOT_FOUND')) {
      return sendError(c, 'NOT_FOUND', 'Resource not found', 404);
    }
    if (error.message.includes('already-exists') || error.message.includes('ALREADY_EXISTS')) {
      return sendError(c, 'CONFLICT', 'Resource already exists', 409);
    }
  }

  // Unknown error
  return sendError(c, 'INTERNAL_ERROR', 'An unexpected error occurred', 500);
});

// Cron triggers (scheduled via wrangler.toml)
export default {
  fetch: app.fetch,

  // Scheduled handler for cron jobs
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    console.log(`[Cron] Triggered: ${event.cron}`);

    try {
      // Import cron functions dynamically
      const { processStuckJobs, cleanupOldJobs } = await import('./image-processing/queue');
      const { cleanupTemporaryUploads } = await import('./r2/client');
      const { getAdminDb } = await import('./auth/firebaseAdmin');

      // Process stuck thumbnail jobs
      await processStuckJobs();

      // Cleanup old jobs
      await cleanupOldJobs();

      // Cleanup temporary uploads for all groups
      const db = getAdminDb();
      const groupsSnap = await db.collection('groups').get();

      for (const groupDoc of groupsSnap.docs) {
        await cleanupTemporaryUploads(env, groupDoc.id);
      }

      console.log('[Cron] Completed successfully');
    } catch (error) {
      console.error('[Cron] Error:', error);
    }
  },
};

// Export for testing
export { app };
export type { Env };