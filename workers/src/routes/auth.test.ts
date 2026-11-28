import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

// Mock Firebase Admin before importing routes
const mockCollection = vi.fn();
const mockDoc = vi.fn();
const mockGet = vi.fn();
const mockSet = vi.fn();
const mockUpdate = vi.fn();
const mockBatch = vi.fn();

const mockDb = {
  collection: mockCollection,
  doc: mockDoc,
  get: mockGet,
  set: mockSet,
  update: mockUpdate,
  batch: mockBatch,
  getAll: vi.fn(),
};

const mockAuth = {
  verifyIdToken: vi.fn(),
  getUser: vi.fn(),
  deleteUser: vi.fn(),
  revokeRefreshTokens: vi.fn(),
  setCustomUserClaims: vi.fn(),
  createCustomToken: vi.fn(),
};

vi.mock('../auth/firebaseAdmin', () => ({
  getAdminAuth: () => mockAuth,
  getAdminDb: () => mockDb,
  verifyIdToken: vi.fn(),
}));

vi.mock('../middleware/auth', () => ({
  authMiddleware: vi.fn(async (c: any, next: any) => {
    c.set('user', {
      uid: 'test-uid',
      email: 'test@example.com',
      displayName: 'Test User',
      emailVerified: true,
      authTime: Math.floor(Date.now() / 1000),
    });
    c.set('firebaseToken', 'mock-token');
    await next();
  }),
  getCurrentUid: vi.fn((c: any) => 'test-uid'),
}));

describe('Auth Routes', () => {
  let app: Hono;

  beforeEach(() => {
    app = new Hono();
    // We need to import after mocks are set up
    vi.resetModules();
    vi.clearAllMocks();

    mockCollection.mockReturnThis();
    mockDoc.mockReturnThis();
    mockBatch.mockReturnThis();
    mockBatch.mockReturnValue({
      set: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      commit: vi.fn().mockResolvedValue(undefined),
    });
  });

  describe('POST /auth/verify', () => {
    it('should return user info with group data', async () => {
      const { authRoutes } = await import('./auth');
      const testApp = new Hono();
      testApp.route('/api/v1/auth', authRoutes);

      const mockUserDoc = { exists: true, data: () => ({ groupId: 'group-123' }) };
      const mockMembershipDoc = { exists: true, data: () => ({ role: 'MEMBER' }) };

      mockGet
        .mockResolvedValueOnce(mockUserDoc)
        .mockResolvedValueOnce(mockMembershipDoc);

      const req = new Request('http://localhost/api/v1/auth/verify', {
        method: 'POST',
        headers: { Authorization: 'Bearer mock-token' },
      });

      const res = await testApp.request(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.data.uid).toBe('test-uid');
      expect(data.data.groupId).toBe('group-123');
      expect(data.data.role).toBe('MEMBER');
    });

    it('should return user info without group if none exists', async () => {
      const { authRoutes } = await import('./auth');
      const testApp = new Hono();
      testApp.route('/api/v1/auth', authRoutes);

      const mockUserDoc = { exists: true, data: () => ({ groupId: null }) };

      mockGet.mockResolvedValueOnce(mockUserDoc);

      const req = new Request('http://localhost/api/v1/auth/verify', {
        method: 'POST',
        headers: { Authorization: 'Bearer mock-token' },
      });

      const res = await testApp.request(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.data.groupId).toBeNull();
      expect(data.data.role).toBeNull();
    });
  });

  describe('POST /auth/sync', () => {
    it('should create user document if not exists', async () => {
      const { authRoutes } = await import('./auth');
      const testApp = new Hono();
      testApp.route('/api/v1/auth', authRoutes);

      const mockUserDoc = { exists: false };
      const mockUpdatedDoc = { exists: true, data: () => ({ uid: 'test-uid', groupId: null }) };

      mockGet
        .mockResolvedValueOnce(mockUserDoc)
        .mockResolvedValueOnce(mockUpdatedDoc);
      mockSet.mockResolvedValue(undefined);

      const req = new Request('http://localhost/api/v1/auth/sync', {
        method: 'POST',
        headers: { Authorization: 'Bearer mock-token' },
      });

      const res = await testApp.request(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.data.isNewUser).toBe(true);
    });
  });

  describe('GET /auth/profile', () => {
    it('should return user profile', async () => {
      const { authRoutes } = await import('./auth');
      const testApp = new Hono();
      testApp.route('/api/v1/auth', authRoutes);

      const mockUserDoc = {
        exists: true,
        data: () => ({
          uid: 'test-uid',
          displayName: 'Test User',
          email: 'test@example.com',
          photoURL: 'https://example.com/photo.jpg',
          createdAt: { toDate: () => new Date('2024-01-01') },
          lastLoginAt: { toDate: () => new Date('2024-01-15') },
          groupId: 'group-123',
        }),
      };

      mockGet.mockResolvedValueOnce(mockUserDoc);

      const req = new Request('http://localhost/api/v1/auth/profile', {
        method: 'GET',
        headers: { Authorization: 'Bearer mock-token' },
      });

      const res = await testApp.request(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.data.displayName).toBe('Test User');
      expect(data.data.groupId).toBe('group-123');
    });

    it('should return 404 if user profile not found', async () => {
      const { authRoutes } = await import('./auth');
      const testApp = new Hono();
      testApp.route('/api/v1/auth', authRoutes);

      const mockUserDoc = { exists: false };

      mockGet.mockResolvedValueOnce(mockUserDoc);

      const req = new Request('http://localhost/api/v1/auth/profile', {
        method: 'GET',
        headers: { Authorization: 'Bearer mock-token' },
      });

      const res = await testApp.request(req);
      expect(res.status).toBe(404);
    });
  });
});