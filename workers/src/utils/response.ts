// Standardized API Response Utilities

import type { Context } from 'hono';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    timestamp: string;
    requestId: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export function createSuccessResponse<T>(
  data: T,
  meta?: Partial<ApiResponse<T>['meta']>
): ApiResponse<T> {
  return {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: crypto.randomUUID(),
      ...meta,
    },
  };
}

export function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, unknown>,
  meta?: Partial<ApiResponse['meta']>
): ApiResponse {
  return {
    success: false,
    error: { code, message, details },
    meta: {
      timestamp: new Date().toISOString(),
      requestId: crypto.randomUUID(),
      ...meta,
    },
  };
}

export function sendSuccess<T>(
  c: Context,
  data: T,
  status: number = 200
): Response {
  return c.json(createSuccessResponse(data), status as any);
}

export function sendError(
  c: Context,
  code: string,
  message: string,
  status: number,
  details?: Record<string, unknown>
): Response {
  return c.json(createErrorResponse(code, message, details), status as any);
}

export function sendPaginated<T>(
  c: Context,
  items: T[],
  nextCursor: string | null,
  hasMore: boolean,
  status = 200
): Response {
  return sendSuccess(c, { items, nextCursor, hasMore } satisfies PaginatedResponse<T>, status);
}

export function handleError(c: Context, error: unknown): Response {
  console.error('[API Error]', error);

  // Handle known AppErrors
  if (error instanceof Error && 'statusCode' in error && 'code' in error) {
    const appError = error as {
      statusCode: number;
      code: string;
      message: string;
      details?: Record<string, unknown>;
    };
    return sendError(c, appError.code, appError.message, appError.statusCode, appError.details);
  }

  // Handle Zod validation errors
  if (error instanceof Error && error.name === 'ZodError') {
    return sendError(
      c,
      'VALIDATION_ERROR',
      'Invalid request data',
      400,
      { issues: (error as any).issues }
    );
  }

  // Handle fetch/network errors
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return sendError(c, 'BAD_GATEWAY', 'Upstream service unavailable', 502);
  }

  // Unknown error
  return sendError(c, 'INTERNAL_ERROR', 'An unexpected error occurred', 500);
}

export function asyncHandler<T extends unknown[]>(
  handler: (c: Context, ...args: T) => Promise<Response>
) {
  return async (c: Context, ...args: T): Promise<Response> => {
    try {
      return await handler(c, ...args);
    } catch (error) {
      return handleError(c, error);
    }
  };
}