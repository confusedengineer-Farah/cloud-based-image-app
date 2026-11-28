import { describe, it, expect } from 'vitest';
import {
  createSuccessResponse,
  createErrorResponse,
  sendSuccess,
  sendError,
  sendPaginated,
  handleError,
  asyncHandler,
  ApiResponse,
  PaginatedResponse,
} from './response';
import { AuthenticationError, ValidationError, InternalError } from './errors';

// Mock Hono Context
function createMockContext() {
  const headers = new Map<string, string>();
  return {
    req: {
      header: (name: string) => headers.get(name.toLowerCase()),
    },
    header: (name: string, value: string) => headers.set(name.toLowerCase(), value),
    json: (data: any, status?: number) => new Response(JSON.stringify(data), { status: status || 200 }),
    get: (key: string) => undefined,
    set: (key: string, value: any) => {},
  } as any;
}

describe('Response Utilities', () => {
  describe('createSuccessResponse', () => {
    it('should create success response with data', () => {
      const response = createSuccessResponse({ foo: 'bar' });
      expect(response.success).toBe(true);
      expect(response.data).toEqual({ foo: 'bar' });
      expect(response.error).toBeUndefined();
      expect(response.meta).toBeDefined();
      expect(response.meta?.timestamp).toBeDefined();
      expect(response.meta?.requestId).toBeDefined();
    });

    it('should include custom meta', () => {
      const response = createSuccessResponse({ foo: 'bar' }, { requestId: 'custom-id' });
      expect(response.meta?.requestId).toBe('custom-id');
    });
  });

  describe('createErrorResponse', () => {
    it('should create error response', () => {
      const response = createErrorResponse('TEST_ERROR', 'Test message', { detail: 'value' });
      expect(response.success).toBe(false);
      expect(response.error).toEqual({
        code: 'TEST_ERROR',
        message: 'Test message',
        details: { detail: 'value' },
      });
      expect(response.meta).toBeDefined();
    });
  });

  describe('sendSuccess', () => {
    it('should return Response with correct status and data', async () => {
      const c = createMockContext();
      const response = sendSuccess(c, { test: 'data' }, 201);
      expect(response.status).toBe(201);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toEqual({ test: 'data' });
    });
  });

  describe('sendError', () => {
    it('should return Response with error details', async () => {
      const c = createMockContext();
      const response = sendError(c, 'TEST_ERROR', 'Test message', 400, { detail: 'value' });
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.success).toBe(false);
      expect(data.error).toEqual({
        code: 'TEST_ERROR',
        message: 'Test message',
        details: { detail: 'value' },
      });
    });
  });

  describe('sendPaginated', () => {
    it('should return paginated response', async () => {
      const c = createMockContext();
      const response = sendPaginated(c, ['a', 'b', 'c'], 'next-cursor', true);
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toEqual({
        items: ['a', 'b', 'c'],
        nextCursor: 'next-cursor',
        hasMore: true,
      });
    });
  });

  describe('handleError', () => {
    it('should handle AppError instances', async () => {
      const c = createMockContext();
      const error = new AuthenticationError('Token expired');
      const response = handleError(c, error);
      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data.error?.code).toBe('AUTHENTICATION_ERROR');
    });

    it('should handle ValidationError', async () => {
      const c = createMockContext();
      const error = new ValidationError('Invalid input', { field: 'email' });
      const response = handleError(c, error);
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error?.code).toBe('VALIDATION_ERROR');
    });

    it('should handle unknown errors', async () => {
      const c = createMockContext();
      const error = new Error('Unknown error');
      const response = handleError(c, error);
      expect(response.status).toBe(500);
      const data = await response.json();
      expect(data.error?.code).toBe('INTERNAL_ERROR');
    });
  });

  describe('asyncHandler', () => {
    it('should handle successful async function', async () => {
      const c = createMockContext();
      const handler = asyncHandler(async () => sendSuccess(c, { ok: true }));
      const response = await handler(c);
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.data).toEqual({ ok: true });
    });

    it('should catch and handle errors', async () => {
      const c = createMockContext();
      const handler = asyncHandler(async () => {
        throw new ValidationError('Invalid');
      });
      const response = await handler(c);
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error?.code).toBe('VALIDATION_ERROR');
    });
  });
});