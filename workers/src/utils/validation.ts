// Validation Utilities using Zod

import { z } from 'zod';
import { ValidationError } from '../utils/errors';

// Common schemas
export const uuidSchema = z.string().uuid('Invalid UUID format');
export const emailSchema = z.string().email('Invalid email format');
export const nonEmptyStringSchema = z.string().min(1, 'Cannot be empty');
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
});

// Auth schemas
export const verifyTokenSchema = z.object({
  // Token comes from Authorization header
});

export const createGroupSchema = z.object({
  body: z.object({
    groupName: z.string().min(1).max(100, 'Group name must be 1-100 characters'),
  }),
});

export const getGroupSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
});

// Invitation schemas
export const createInvitationSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
  body: z.object({
    email: emailSchema,
  }),
});

export const listInvitationsSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
});

export const revokeInvitationSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    invitationId: uuidSchema,
  }),
});

export const acceptInvitationSchema = z.object({
  param: z.object({
    token: z.string().min(1, 'Invitation token required'),
  }),
});

// Member schemas
export const listMembersSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
});

export const removeMemberSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    uid: z.string().min(1, 'User ID required'),
  }),
});

// Photo schemas
export const getUploadUrlSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
  body: z.object({
    fileName: z.string().min(1).max(255),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']),
    fileSize: z.number().int().min(1).max(50 * 1024 * 1024, 'Max 50MB per photo'),
    albumId: uuidSchema.optional(),
  }),
});

export const completeUploadSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
  body: z.object({
    photoId: uuidSchema,
    objectKey: z.string().min(1),
    originalFileName: z.string().min(1).max(255),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']),
    width: z.number().int().min(1).max(10000),
    height: z.number().int().min(1).max(10000),
    fileSizeBytes: z.number().int().min(1).max(50 * 1024 * 1024),
    albumId: uuidSchema.optional(),
  }),
});

export const listPhotosSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
  query: paginationSchema.extend({
    status: z.enum(['PENDING', 'PROCESSING', 'READY', 'FAILED']).optional(),
  }),
});

export const getPhotoSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    photoId: uuidSchema,
  }),
});

export const getDownloadUrlSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    photoId: uuidSchema,
  }),
});

export const deletePhotoSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    photoId: uuidSchema,
  }),
});

// Album schemas
export const createAlbumSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
  body: z.object({
    name: z.string().min(1).max(100, 'Album name must be 1-100 characters'),
    description: z.string().max(500).optional(),
    coverPhotoId: uuidSchema.optional(),
  }),
});

export const listAlbumsSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
});

export const getAlbumSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    albumId: uuidSchema,
  }),
});

export const updateAlbumSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    albumId: uuidSchema,
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    coverPhotoId: uuidSchema.nullable().optional(),
  }),
});

export const deleteAlbumSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    albumId: uuidSchema,
  }),
});

export const addPhotoToAlbumSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    albumId: uuidSchema,
  }),
  body: z.object({
    photoId: uuidSchema,
  }),
});

export const removePhotoFromAlbumSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
    albumId: uuidSchema,
    photoId: uuidSchema,
  }),
});

// Storage schemas
export const getStorageUsageSchema = z.object({
  param: z.object({
    groupId: uuidSchema,
  }),
});

// Validation middleware factory
export function validate(schema: z.ZodSchema) {
  return async (c: any, next: any) => {
    try {
      const result = await schema.safeParseAsync({
        param: c.req.param(),
        query: Object.fromEntries(c.req.query()),
        body: await c.req.json().catch(() => ({})),
      });

      if (!result.success) {
        throw new ValidationError('Invalid request data', { issues: result.error.issues });
      }

      // Attach validated data to context
      c.set('validated', result.data);
      await next();
    } catch (error) {
      if (error instanceof ValidationError) throw error;
      throw new ValidationError('Validation failed', { originalError: String(error) });
    }
  };
}

// Helper to get validated data
export function getValidated<T>(c: any): T {
  return c.get('validated') as T;
}

// Sanitize filename for safe storage
export function sanitizeFileName(fileName: string): string {
  return fileName
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .substring(0, 255);
}

// Validate image MIME type
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
] as const;

export function isAllowedMimeType(mimeType: string): mimeType is typeof ALLOWED_MIME_TYPES[number] {
  return ALLOWED_MIME_TYPES.includes(mimeType as any);
}

// File size limits
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_BATCH_SIZE = 50;