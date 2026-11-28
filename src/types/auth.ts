// Authentication Types

import { User } from 'firebase/auth';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  displayName: string;
}

export interface AuthTokens {
  idToken: string;
  refreshToken: string;
}

export interface VerifiedTokenResponse {
  uid: string;
  email: string;
  displayName: string;
  groupId: string | null;
  role: 'ADMIN' | 'MEMBER';
}

// Convert Firebase User to our AuthUser
export const toAuthUser = (user: User): AuthUser => ({
  uid: user.uid,
  email: user.email,
  displayName: user.displayName,
  photoURL: user.photoURL,
  emailVerified: user.emailVerified,
});