// Authentication Middleware - Verifies Firebase ID Tokens

import type { Context, Next } from 'hono';
import { verifyIdToken } from '../auth/firebaseAdmin';
import { AuthenticationError } from '../utils/errors';

// Extend Hono context with user info
declare module 'hono' {
  interface ContextVariableMap {
    user: {
      uid: string;
      email: string;
      displayName?: string;
      emailVerified: boolean;
      authTime: number;
    };
    firebaseToken: string;
  }
}

export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AuthenticationError('Missing or invalid Authorization header');
  }

  const idToken = authHeader.slice(7); // Remove 'Bearer ' prefix

  try {
    const decodedToken = await verifyIdToken(idToken);

    // Attach user info to context
    c.set('user', {
      uid: decodedToken.uid,
      email: decodedToken.email || '',
      displayName: decodedToken.name,
      emailVerified: decodedToken.email_verified || false,
      authTime: decodedToken.auth_time || Math.floor(Date.now() / 1000),
    });

    c.set('firebaseToken', idToken);

    await next();
  } catch (error) {
    console.error('[Auth Middleware] Token verification failed:', error);

    // Provide more specific error messages
    if (error instanceof Error) {
      if (error.message.includes('expired') || error.message.includes('expired')) {
        throw new AuthenticationError('Token expired. Please sign in again.');
      }
      if (error.message.includes('revoked')) {
        throw new AuthenticationError('Token revoked. Please sign in again.');
      }
      if (error.message.includes('invalid')) {
        throw new AuthenticationError('Invalid token. Please sign in again.');
      }
    }

    throw new AuthenticationError('Authentication failed');
  }
}

// Optional auth - doesn't throw if no token, but attaches user if valid
export async function optionalAuthMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const idToken = authHeader.slice(7);

  try {
    const decodedToken = await verifyIdToken(idToken);
    c.set('user', {
      uid: decodedToken.uid,
      email: decodedToken.email || '',
      displayName: decodedToken.name,
      emailVerified: decodedToken.email_verified || false,
      authTime: decodedToken.auth_time || Math.floor(Date.now() / 1000),
    });
    c.set('firebaseToken', idToken);
  } catch {
    // Ignore invalid tokens in optional auth
  }

  await next();
}

// Get current user from context (throws if not authenticated)
export function getCurrentUser(c: Context) {
  const user = c.get('user');
  if (!user) {
    throw new AuthenticationError('User not authenticated');
  }
  return user;
}

// Get current user UID (throws if not authenticated)
export function getCurrentUid(c: Context): string {
  return getCurrentUser(c).uid;
}

// Get Firebase token from context
export function getFirebaseToken(c: Context): string {
  const token = c.get('firebaseToken');
  if (!token) {
    throw new AuthenticationError('Firebase token not available');
  }
  return token;
}