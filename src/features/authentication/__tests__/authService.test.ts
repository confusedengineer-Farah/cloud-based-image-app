// Auth Service Tests

import { authService } from '../authService';

// Mock firebase
jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: null,
  })),
  signInWithEmailAndPassword: jest.fn(() => Promise.resolve({ user: { uid: 'test-uid', email: 'test@example.com' } })),
  createUserWithEmailAndPassword: jest.fn(() => Promise.resolve({ user: { uid: 'test-uid', email: 'test@example.com' } })),
  signOut: jest.fn(() => Promise.resolve()),
  sendPasswordResetEmail: jest.fn(() => Promise.resolve()),
  sendEmailVerification: jest.fn(() => Promise.resolve()),
  updateProfile: jest.fn(() => Promise.resolve()),
  onAuthStateChanged: jest.fn((auth, callback) => {
    callback(null);
    return jest.fn();
  }),
  GoogleAuthProvider: {
    credential: jest.fn(),
  },
  signInWithCredential: jest.fn(() => Promise.resolve({ user: { uid: 'test-uid', email: 'test@example.com' } })),
  GoogleAuthProvider: {
    credential: jest.fn(),
  },
}));

jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(),
  getApps: jest.fn(() => []),
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(() => Promise.resolve(true)),
    signIn: jest.fn(() => Promise.resolve({ data: { idToken: 'google-id-token' } })),
    signOut: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve()),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native', () => ({
  ...jest.requireActual('react-native'),
  Platform: {
    OS: 'ios',
  },
}));

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates singleton instance', () => {
    expect(authService).toBeDefined();
    expect(typeof authService.signInWithEmail).toBe('function');
    expect(typeof authService.registerWithEmail).toBe('function');
    expect(typeof authService.signInWithGoogle).toBe('function');
    expect(typeof authService.signOut).toBe('function');
    expect(typeof authService.getIdToken).toBe('function');
    expect(typeof authService.getCurrentUser).toBe('function');
  });

  it('signInWithEmail calls firebase auth', async () => {
    const result = await authService.signInWithEmail('test@example.com', 'password123');
    expect(result).toBeDefined();
    expect(result.uid).toBe('test-uid');
    expect(result.email).toBe('test@example.com');
  });

  it('registerWithEmail calls firebase auth', async () => {
    const result = await authService.registerWithEmail('test@example.com', 'password123', 'Test User');
    expect(result).toBeDefined();
    expect(result.uid).toBe('test-uid');
    expect(result.email).toBe('test@example.com');
  });

  it('signInWithGoogle calls Google sign-in', async () => {
    const result = await authService.signInWithGoogle();
    expect(result).toBeDefined();
    expect(result.uid).toBe('test-uid');
  });

  it('signOut calls firebase signOut', async () => {
    await authService.signOut();
    expect(require('firebase/auth').signOut).toHaveBeenCalled();
  });

  it('sendPasswordReset calls firebase sendPasswordResetEmail', async () => {
    await authService.sendPasswordReset('test@example.com');
    expect(require('firebase/auth').sendPasswordResetEmail).toHaveBeenCalled();
  });

  it('getIdToken returns token from current user', async () => {
    // Mock current user with getIdToken
    const mockUser = {
      getIdToken: jest.fn(() => Promise.resolve('mock-token')),
    };
    require('firebase/auth').getAuth.mockReturnValue({
      currentUser: mockUser,
    });

    const token = await authService.getIdToken();
    expect(token).toBe('mock-token');
    expect(mockUser.getIdToken).toHaveBeenCalledWith(false);
  });

  it('getIdToken returns null when no user', async () => {
    require('firebase/auth').getAuth.mockReturnValue({
      currentUser: null,
    });

    const token = await authService.getIdToken();
    expect(token).toBeNull();
  });

  it('getCurrentUser returns current user', () => {
    const mockUser = { uid: 'test-uid', email: 'test@example.com' };
    require('firebase/auth').getAuth.mockReturnValue({
      currentUser: mockUser,
    });

    const user = authService.getCurrentUser();
    expect(user).toEqual(mockUser);
  });
});