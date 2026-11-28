import { describe, it, expect } from 'vitest';
import {
  AppError,
  AuthenticationError,
  AuthorizationError,
  ValidationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  InternalError,
  isAppError,
  getErrorStatusCode,
  getErrorCode,
  getErrorDetails,
} from './errors';

describe('Error Classes', () => {
  describe('AppError', () => {
    it('should create error with correct properties', () => {
      const error = new AppError('Test message', 400, 'TEST_ERROR', { detail: 'value' });
      expect(error.message).toBe('Test message');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('TEST_ERROR');
      expect(error.details).toEqual({ detail: 'value' });
      expect(error.name).toBe('AppError');
    });
  });

  describe('AuthenticationError', () => {
    it('should default to 401 and AUTHENTICATION_ERROR', () => {
      const error = new AuthenticationError();
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('AUTHENTICATION_ERROR');
      expect(error.message).toBe('Authentication required');
    });

    it('should accept custom message and details', () => {
      const error = new AuthenticationError('Custom message', { reason: 'expired' });
      expect(error.message).toBe('Custom message');
      expect(error.details).toEqual({ reason: 'expired' });
    });
  });

  describe('AuthorizationError', () => {
    it('should default to 403 and AUTHORIZATION_ERROR', () => {
      const error = new AuthorizationError();
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe('AUTHORIZATION_ERROR');
    });
  });

  describe('ValidationError', () => {
    it('should default to 400 and VALIDATION_ERROR', () => {
      const error = new ValidationError('Invalid input');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.message).toBe('Invalid input');
    });
  });

  describe('NotFoundError', () => {
    it('should format message with resource and id', () => {
      const error = new NotFoundError('Photo', '123');
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe('NOT_FOUND');
      expect(error.message).toBe('Photo not found: 123');
      expect(error.details).toEqual({ resource: 'Photo', id: '123' });
    });

    it('should work without id', () => {
      const error = new NotFoundError('Group');
      expect(error.message).toBe('Group not found');
      expect(error.details).toEqual({ resource: 'Group', id: undefined });
    });
  });

  describe('ConflictError', () => {
    it('should default to 409 and CONFLICT', () => {
      const error = new ConflictError('Already exists');
      expect(error.statusCode).toBe(409);
      expect(error.code).toBe('CONFLICT');
    });
  });

  describe('RateLimitError', () => {
    it('should default to 429 and RATE_LIMIT_EXCEEDED', () => {
      const error = new RateLimitError();
      expect(error.statusCode).toBe(429);
      expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
      expect(error.details).toEqual({ retryAfter: undefined });
    });

    it('should include retryAfter in details', () => {
      const error = new RateLimitError('Too many requests', 60);
      expect(error.details).toEqual({ retryAfter: 60 });
    });
  });

  describe('InternalError', () => {
    it('should default to 500 and INTERNAL_ERROR', () => {
      const error = new InternalError();
      expect(error.statusCode).toBe(500);
      expect(error.code).toBe('INTERNAL_ERROR');
    });
  });

  describe('Type Guards', () => {
    it('isAppError should return true for AppError instances', () => {
      expect(isAppError(new AuthenticationError())).toBe(true);
      expect(isAppError(new AuthorizationError())).toBe(true);
      expect(isAppError(new ValidationError('test'))).toBe(true);
      expect(isAppError(new Error())).toBe(false);
      expect(isAppError('string')).toBe(false);
      expect(isAppError(null)).toBe(false);
      expect(isAppError(undefined)).toBe(false);
    });

    it('getErrorStatusCode should return correct status code', () => {
      expect(getErrorStatusCode(new AuthenticationError())).toBe(401);
      expect(getErrorStatusCode(new AuthorizationError())).toBe(403);
      expect(getErrorStatusCode(new ValidationError('test'))).toBe(400);
      expect(getErrorStatusCode(new NotFoundError('test'))).toBe(404);
      expect(getErrorStatusCode(new ConflictError('test'))).toBe(409);
      expect(getErrorStatusCode(new RateLimitError())).toBe(429);
      expect(getErrorStatusCode(new InternalError())).toBe(500);
      expect(getErrorStatusCode(new Error())).toBe(500);
    });

    it('getErrorCode should return correct code', () => {
      expect(getErrorCode(new AuthenticationError())).toBe('AUTHENTICATION_ERROR');
      expect(getErrorCode(new AuthorizationError())).toBe('AUTHORIZATION_ERROR');
      expect(getErrorCode(new ValidationError('test'))).toBe('VALIDATION_ERROR');
      expect(getErrorCode(new Error())).toBe('UNKNOWN_ERROR');
    });

    it('getErrorDetails should return details for AppError', () => {
      const error = new ValidationError('test', { field: 'email' });
      expect(getErrorDetails(error)).toEqual({ field: 'email' });
      expect(getErrorDetails(new Error())).toBeUndefined();
    });
  });
});