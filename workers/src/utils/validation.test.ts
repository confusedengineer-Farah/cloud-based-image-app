import { describe, it, expect } from 'vitest';
import {
  uuidSchema,
  emailSchema,
  nonEmptyStringSchema,
  paginationSchema,
  createGroupSchema,
  getUploadUrlSchema,
  completeUploadSchema,
  listPhotosSchema,
  sanitizeFileName,
  isAllowedMimeType,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  MAX_BATCH_SIZE,
} from './validation';
import { ValidationError } from './errors';

describe('Validation Schemas', () => {
  describe('uuidSchema', () => {
    it('should accept valid UUIDs', () => {
      expect(uuidSchema.safeParse('123e4567-e89b-12d3-a456-426614174000').success).toBe(true);
      expect(uuidSchema.safeParse('00000000-0000-0000-0000-000000000000').success).toBe(true);
    });

    it('should reject invalid UUIDs', () => {
      expect(uuidSchema.safeParse('not-a-uuid').success).toBe(false);
      expect(uuidSchema.safeParse('').success).toBe(false);
      expect(uuidSchema.safeParse('123').success).toBe(false);
    });
  });

  describe('emailSchema', () => {
    it('should accept valid emails', () => {
      expect(emailSchema.safeParse('user@example.com').success).toBe(true);
      expect(emailSchema.safeParse('test.email+tag@domain.co.uk').success).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(emailSchema.safeParse('invalid').success).toBe(false);
      expect(emailSchema.safeParse('@domain.com').success).toBe(false);
      expect(emailSchema.safeParse('user@').success).toBe(false);
    });
  });

  describe('paginationSchema', () => {
    it('should use defaults', () => {
      const result = paginationSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(20);
        expect(result.data.sort).toBe('newest');
      }
    });

    it('should accept valid values', () => {
      const result = paginationSchema.safeParse({ limit: 50, cursor: 'abc', sort: 'oldest' });
      expect(result.success).toBe(true);
    });

    it('should reject invalid limit', () => {
      expect(paginationSchema.safeParse({ limit: 0 }).success).toBe(false);
      expect(paginationSchema.safeParse({ limit: 101 }).success).toBe(false);
      expect(paginationSchema.safeParse({ limit: -1 }).success).toBe(false);
    });

    it('should reject invalid sort', () => {
      expect(paginationSchema.safeParse({ sort: 'invalid' }).success).toBe(false);
    });
  });

  describe('createGroupSchema', () => {
    it('should accept valid group name', () => {
      const result = createGroupSchema.shape.body.safeParse({ groupName: 'My Group' });
      expect(result.success).toBe(true);
    });

    it('should reject empty group name', () => {
      const result = createGroupSchema.shape.body.safeParse({ groupName: '' });
      expect(result.success).toBe(false);
    });

    it('should reject too long group name', () => {
      const result = createGroupSchema.shape.body.safeParse({ groupName: 'a'.repeat(101) });
      expect(result.success).toBe(false);
    });
  });

  describe('getUploadUrlSchema', () => {
    it('should accept valid upload request', () => {
      const result = getUploadUrlSchema.shape.body.safeParse({
        fileName: 'photo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1024 * 1024,
        albumId: '123e4567-e89b-12d3-a456-426614174000',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid mime type', () => {
      const result = getUploadUrlSchema.shape.body.safeParse({
        fileName: 'photo.jpg',
        mimeType: 'image/gif',
        fileSize: 1024 * 1024,
      });
      expect(result.success).toBe(false);
    });

    it('should reject too large file', () => {
      const result = getUploadUrlSchema.shape.body.safeParse({
        fileName: 'photo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 60 * 1024 * 1024, // 60MB
      });
      expect(result.success).toBe(false);
    });

    it('should accept all allowed mime types', () => {
      for (const mimeType of ALLOWED_MIME_TYPES) {
        const result = getUploadUrlSchema.shape.body.safeParse({
          fileName: 'photo.jpg',
          mimeType,
          fileSize: 1024 * 1024,
        });
        expect(result.success).toBe(true);
      }
    });
  });

  describe('completeUploadSchema', () => {
    it('should accept valid complete upload request', () => {
      const result = completeUploadSchema.shape.body.safeParse({
        photoId: '123e4567-e89b-12d3-a456-426614174000',
        objectKey: 'groups/abc/photos/123/original.jpg',
        originalFileName: 'photo.jpg',
        mimeType: 'image/jpeg',
        width: 1920,
        height: 1080,
        fileSizeBytes: 1024 * 1024,
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid dimensions', () => {
      const result = completeUploadSchema.shape.body.safeParse({
        photoId: '123e4567-e89b-12d3-a456-426614174000',
        objectKey: 'groups/abc/photos/123/original.jpg',
        originalFileName: 'photo.jpg',
        mimeType: 'image/jpeg',
        width: 0,
        height: 1080,
        fileSizeBytes: 1024 * 1024,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('listPhotosSchema', () => {
    it('should accept valid status filter', () => {
      const result = listPhotosSchema.shape.query.safeParse({ status: 'READY' });
      expect(result.success).toBe(true);
    });

    it('should reject invalid status', () => {
      const result = listPhotosSchema.shape.query.safeParse({ status: 'INVALID' });
      expect(result.success).toBe(false);
    });
  });
});

describe('Utility Functions', () => {
  describe('sanitizeFileName', () => {
    it('should replace special characters', () => {
      expect(sanitizeFileName('photo@#$.jpg')).toBe('photo___.jpg');
      expect(sanitizeFileName('my photo.jpg')).toBe('my_photo.jpg');
    });

    it('should preserve allowed characters', () => {
      expect(sanitizeFileName('photo-123_test.jpg')).toBe('photo-123_test.jpg');
    });

    it('should truncate long filenames', () => {
      const longName = 'a'.repeat(300) + '.jpg';
      expect(sanitizeFileName(longName).length).toBe(255);
    });
  });

  describe('isAllowedMimeType', () => {
    it('should return true for allowed types', () => {
      expect(isAllowedMimeType('image/jpeg')).toBe(true);
      expect(isAllowedMimeType('image/png')).toBe(true);
      expect(isAllowedMimeType('image/webp')).toBe(true);
      expect(isAllowedMimeType('image/heic')).toBe(true);
      expect(isAllowedMimeType('image/heif')).toBe(true);
    });

    it('should return false for disallowed types', () => {
      expect(isAllowedMimeType('image/gif')).toBe(false);
      expect(isAllowedMimeType('video/mp4')).toBe(false);
      expect(isAllowedMimeType('application/pdf')).toBe(false);
    });
  });

  describe('Constants', () => {
    it('should have correct file size limit', () => {
      expect(MAX_FILE_SIZE).toBe(50 * 1024 * 1024); // 50MB
    });

    it('should have correct batch size limit', () => {
      expect(MAX_BATCH_SIZE).toBe(50);
    });

    it('should have all allowed mime types', () => {
      expect(ALLOWED_MIME_TYPES).toContain('image/jpeg');
      expect(ALLOWED_MIME_TYPES).toContain('image/png');
      expect(ALLOWED_MIME_TYPES).toContain('image/webp');
      expect(ALLOWED_MIME_TYPES).toContain('image/heic');
      expect(ALLOWED_MIME_TYPES).toContain('image/heif');
      expect(ALLOWED_MIME_TYPES.length).toBe(5);
    });
  });
});