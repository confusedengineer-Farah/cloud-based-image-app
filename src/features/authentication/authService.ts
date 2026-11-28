// Firebase Authentication Service

import React, { useState, useEffect } from 'react';
import {
  initializeApp,
  getApps,
  FirebaseApp,
} from 'firebase/app';
import {
  getAuth,
  Auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  User,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// Firebase Config - Replace with your actual config
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
let app: FirebaseApp;
let auth: Auth;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

auth = getAuth(app);

// Configure Google Sign-In
if (Platform.OS !== 'web') {
  GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    offlineAccess: true,
  });
}

const TOKEN_STORAGE_KEY = 'firebase_id_token';
const USER_STORAGE_KEY = 'firebase_user';

// Auth Service Class
class AuthService {
  private auth: Auth;
  private listeners: Set<(user: User | null) => void> = new Set();
  private currentUser: User | null = null;

  constructor() {
    this.auth = auth;
    this.initAuthListener();
    this.restoreSession();
  }

  private initAuthListener() {
    onAuthStateChanged(this.auth, async (user) => {
      this.currentUser = user;
      if (user) {
        const token = await user.getIdToken(true);
        await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
        await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
        }));
      } else {
        await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
        await SecureStore.deleteItemAsync(USER_STORAGE_KEY);
      }
      this.listeners.forEach(listener => listener(user));
    });
  }

  private async restoreSession() {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
      if (token && this.auth.currentUser) {
        // Token will be refreshed by onAuthStateChanged
      }
    } catch (error) {
      console.warn('Failed to restore session:', error);
    }
  }

  // Get current user
  getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  // Get ID token for API calls
  async getIdToken(forceRefresh = false): Promise<string | null> {
    const user = this.auth.currentUser;
    if (!user) return null;
    return user.getIdToken(forceRefresh);
  }

  // Get stored ID token (faster, may be stale)
  async getStoredIdToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  // Subscribe to auth changes
  onAuthStateChange(listener: (user: User | null) => void): () => void {
    this.listeners.add(listener);
    // Immediately call with current user
    listener(this.auth.currentUser);
    return () => this.listeners.delete(listener);
  }

  // Email/Password Sign In
  async signInWithEmail(email: string, password: string): Promise<User> {
    const result = await signInWithEmailAndPassword(this.auth, email, password);
    return result.user;
  }

  // Email/Password Register
  async registerWithEmail(email: string, password: string, displayName: string): Promise<User> {
    const result = await createUserWithEmailAndPassword(this.auth, email, password);
    if (result.user) {
      await updateProfile(result.user, { displayName });
      await sendEmailVerification(result.user);
    }
    return result.user;
  }

  // Google Sign In
  async signInWithGoogle(): Promise<User> {
    if (Platform.OS === 'web') {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(this.auth, provider);
      return result.user;
    }

    // Check if Google Play Services are available
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    const { data } = await GoogleSignin.signIn();
    if (!data || !data.idToken) {
      throw new Error('Google sign-in failed: no ID token');
    }
    const credential = GoogleAuthProvider.credential(data.idToken);
    const result = await signInWithCredential(this.auth, credential);
    return result.user;
  }

  // Sign Out
  async signOut(): Promise<void> {
    if (Platform.OS !== 'web') {
      try {
        await GoogleSignin.signOut();
      } catch (error) {
        console.warn('Google sign out failed:', error);
      }
    }
    await firebaseSignOut(this.auth);
  }

  // Password Reset
  async sendPasswordReset(email: string): Promise<void> {
    await sendPasswordResetEmail(this.auth, email);
  }

  // Send Email Verification
  async sendVerificationEmail(): Promise<void> {
    const user = this.auth.currentUser;
    if (user) {
      await sendEmailVerification(user);
    }
  }

  // Check if email is verified
  isEmailVerified(): boolean {
    return this.auth.currentUser?.emailVerified ?? false;
  }

  // Update display name
  async updateDisplayName(name: string): Promise<void> {
    const user = this.auth.currentUser;
    if (user) {
      await updateProfile(user, { displayName: name });
    }
  }

  // Delete account
  async deleteAccount(): Promise<void> {
    const user = this.auth.currentUser;
    if (user) {
      await user.delete();
    }
  }
}

// Singleton instance
export const authService = new AuthService();

// React Hook for Auth
export const useAuth = () => {
  const [user, setUser] = useState<User | null>(authService.getCurrentUser());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChange((user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      await authService.signInWithEmail(email, password);
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const registerWithEmail = async (email: string, password: string, displayName: string) => {
    setError(null);
    setLoading(true);
    try {
      await authService.registerWithEmail(email, password, displayName);
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await authService.signInWithGoogle();
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      await authService.signOut();
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const sendPasswordReset = async (email: string) => {
    setError(null);
    try {
      await authService.sendPasswordReset(email);
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const updateDisplayName = async (name: string) => {
    setError(null);
    try {
      await authService.updateDisplayName(name);
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const sendVerificationEmail = async () => {
    setError(null);
    try {
      await authService.sendVerificationEmail();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const isEmailVerified = () => authService.isEmailVerified();

  return {
    user,
    loading,
    error,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    signOut,
    sendPasswordReset,
    updateDisplayName,
    sendVerificationEmail,
    isEmailVerified,
    getIdToken: authService.getIdToken.bind(authService),
    getStoredIdToken: authService.getStoredIdToken.bind(authService),
  };
};