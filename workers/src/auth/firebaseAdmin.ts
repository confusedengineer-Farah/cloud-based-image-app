// Firebase Admin SDK Initialization for Cloudflare Workers

import { getApps, initializeApp, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

// Parse Firebase credentials from environment variables
function getFirebaseCredentials() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Missing Firebase Admin credentials. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY as secrets.'
    );
  }

  return {
    projectId,
    clientEmail,
    privateKey,
  };
}

// Initialize Firebase Admin (singleton pattern for Workers)
let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

export function getFirebaseAdmin(): { app: App; auth: Auth; db: Firestore } {
  if (!adminApp) {
    const credentials = getFirebaseCredentials();

    adminApp = getApps().length === 0
      ? initializeApp({
          credential: cert(credentials),
          projectId: credentials.projectId,
        })
      : getApps()[0];

    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);

    // Configure Firestore settings
    adminDb.settings({
      ignoreUndefinedProperties: true,
    });
  }

  return { app: adminApp, auth: adminAuth!, db: adminDb! };
}

export function getAdminAuth(): Auth {
  return getFirebaseAdmin().auth;
}

export function getAdminDb(): Firestore {
  return getFirebaseAdmin().db;
}

// Verify Firebase ID token
export async function verifyIdToken(idToken: string) {
  const { auth } = getFirebaseAdmin();
  try {
    const decodedToken = await auth.verifyIdToken(idToken, true); // checkRevoked = true
    return decodedToken;
  } catch (error) {
    console.error('[Firebase Auth] Token verification failed:', error);
    throw error;
  }
}

// Get user by UID
export async function getUserByUid(uid: string) {
  const { auth } = getFirebaseAdmin();
  try {
    return await auth.getUser(uid);
  } catch (error) {
    console.error('[Firebase Auth] Get user failed:', error);
    throw error;
  }
}

// Create custom token (for testing)
export async function createCustomToken(uid: string, claims?: Record<string, any>) {
  const { auth } = getFirebaseAdmin();
  return auth.createCustomToken(uid, claims);
}

// Revoke refresh tokens (logout everywhere)
export async function revokeRefreshTokens(uid: string) {
  const { auth } = getFirebaseAdmin();
  await auth.revokeRefreshTokens(uid);
}

// Set custom user claims (e.g., admin role)
export async function setCustomUserClaims(uid: string, claims: Record<string, any>) {
  const { auth } = getFirebaseAdmin();
  await auth.setCustomUserClaims(uid, claims);
}

export type { App, Auth, Firestore };