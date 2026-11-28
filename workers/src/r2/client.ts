// R2 Client for Cloudflare Workers

import { getAdminDb } from '../auth/firebaseAdmin';
import { R2Bucket } from '@cloudflare/workers-types';

// Get R2 bucket from bindings
export function getR2Bucket(env: { R2_BUCKET: R2Bucket }): R2Bucket {
  if (!env.R2_BUCKET) {
    throw new Error('R2_BUCKET binding not found. Check wrangler.toml configuration.');
  }
  return env.R2_BUCKET;
}

// Object key structure helpers
export const R2Paths = {
  // Original photo: groups/{groupId}/photos/{photoId}/original.{ext}
  original: (groupId: string, photoId: string, extension: string) =>
    `groups/${groupId}/photos/${photoId}/original.${extension}`,

  // Thumbnail: groups/{groupId}/photos/{photoId}/thumbnail.webp
  thumbnail: (groupId: string, photoId: string) =>
    `groups/${groupId}/photos/${photoId}/thumbnail.webp`,

  // Metadata: groups/{groupId}/photos/{photoId}/metadata.json
  metadata: (groupId: string, photoId: string) =>
    `groups/${groupId}/photos/${photoId}/metadata.json`,

  // Temporary upload: groups/{groupId}/temporary/{uploadId}/{fileName}
  temporary: (groupId: string, uploadId: string, fileName: string) =>
    `groups/${groupId}/temporary/${uploadId}/${fileName}`,

  // Get extension from MIME type
  getExtension: (mimeType: string): string => {
    const map: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/heic': 'heic',
      'image/heif': 'heif',
    };
    return map[mimeType] || 'bin';
  },

  // Parse photo ID from object key
  parsePhotoId: (key: string): string | null => {
    const match = key.match(/groups\/[^/]+\/photos\/([^/]+)\//);
    return match ? match[1] : null;
  },

  // Parse group ID from object key
  parseGroupId: (key: string): string | null => {
    const match = key.match(/groups\/([^/]+)\//);
    return match ? match[1] : null;
  },
};

// R2 Operations
export class R2Client {
  private bucket: R2Bucket;

  constructor(env: { R2_BUCKET: R2Bucket }) {
    this.bucket = getR2Bucket(env);
  }

  // Check if object exists
  async exists(key: string): Promise<boolean> {
    try {
      const obj = await this.bucket.head(key);
      return obj !== null;
    } catch {
      return false;
    }
  }

  // Get object metadata
  async head(key: string) {
    return this.bucket.head(key);
  }

  // Get object
  async get(key: string) {
    return this.bucket.get(key);
  }

  // Put object
  async put(key: string, value: ReadableStream | ArrayBuffer | string, options?: R2PutOptions) {
    return this.bucket.put(key, value, options);
  }

  // Delete object
  async delete(key: string) {
    return this.bucket.delete(key);
  }

  // Delete multiple objects
  async deleteMany(keys: string[]) {
    return this.bucket.delete(keys);
  }

  // List objects with prefix
  async list(prefix: string, options?: R2ListOptions) {
    return this.bucket.list({ prefix, ...options });
  }

  // Copy object (not available in R2 binding, use put + delete instead)
  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const obj = await this.bucket.get(sourceKey);
    if (!obj) throw new Error('Source object not found');
    await this.bucket.put(destinationKey, obj.body!);
  }

  // Generate presigned PUT URL for direct upload
  async createPresignedPutUrl(
    key: string,
    options: {
      expiresIn?: number; // seconds
      contentType?: string;
      contentLength?: number;
    } = {}
  ): Promise<{ url: string; expiresAt: Date }> {
    const { expiresIn = 300, contentType, contentLength } = options; // 5 min default

    const url = new URL(`https://${process.env.R2_BUCKET_NAME || 'private-friends-photos'}.r2.cloudflarestorage.com/${key}`);
    url.searchParams.set('X-Amz-Algorithm', 'AWS4-HMAC-SHA256');
    url.searchParams.set('X-Amz-Credential', `${process.env.R2_ACCESS_KEY_ID}/${new Date().toISOString().slice(0, 10).replace(/-/g, '')}/auto/r2/aws4_request`);
    url.searchParams.set('X-Amz-Date', new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z');
    url.searchParams.set('X-Amz-Expires', String(expiresIn));
    url.searchParams.set('X-Amz-SignedHeaders', 'host');

    // Note: In production, use AWS SDK v3 @aws-sdk/s3-request-presigner
    // For Workers, we'll use the built-in R2 presigned URL capability
    // This is a simplified version - actual implementation uses the S3 API

    // For now, return a placeholder - actual implementation needs AWS SDK
    const presignedUrl = await this.generatePresignedUrl('PUT', key, expiresIn, {
      'Content-Type': contentType,
      'Content-Length': contentLength?.toString(),
    });

    return {
      url: presignedUrl,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    };
  }

  // Generate presigned GET URL for download
  async createPresignedGetUrl(
    key: string,
    options: {
      expiresIn?: number; // seconds
      responseContentDisposition?: string;
    } = {}
  ): Promise<{ url: string; expiresAt: Date }> {
    const { expiresIn = 600, responseContentDisposition } = options; // 10 min default

    const presignedUrl = await this.generatePresignedUrl('GET', key, expiresIn, {
      'Response-Content-Disposition': responseContentDisposition,
    });

    return {
      url: presignedUrl,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    };
  }

  // Internal: Generate presigned URL using AWS SigV4
  // In production, use @aws-sdk/s3-request-presigner
  private async generatePresignedUrl(
    method: 'GET' | 'PUT',
    key: string,
    expiresIn: number,
    extraParams: Record<string, string | undefined> = {}
  ): Promise<string> {
    // This is a simplified implementation
    // In production, you should use the AWS SDK v3 presigner:
    //
    // import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
    // import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
    //
    // const client = new S3Client({
    //   region: 'auto',
    //   endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    //   credentials: {
    //     accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    //     secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    //   },
    // });
    //
    // const command = method === 'PUT'
    //   ? new PutObjectCommand({ Bucket: process.env.R2_BUCKET_NAME || 'private-friends-photos', Key: key, ... })
    //   : new GetObjectCommand({ Bucket: process.env.R2_BUCKET_NAME || 'private-friends-photos', Key: key, ... });
    // const url = await getSignedUrl(client, command, { expiresIn });

    // For now, return a mock URL structure - replace with actual implementation
    const baseUrl = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET_NAME || 'private-friends-photos'}/${key}`;
    const params = new URLSearchParams({
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': `${process.env.R2_ACCESS_KEY_ID!}/${new Date().toISOString().slice(0, 10).replace(/-/g, '')}/auto/r2/aws4_request`,
      'X-Amz-Date': new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
      'X-Amz-Expires': String(expiresIn),
      'X-Amz-SignedHeaders': 'host',
      ...Object.fromEntries(Object.entries(extraParams).filter(([, v]) => v !== undefined)),
    });

    // Note: The actual signature would be computed here
    // This is a placeholder - implement with AWS SDK in production
    return `${baseUrl}?${params.toString()}&X-Amz-Signature=SIGNATURE_PLACEHOLDER`;
  }
}

// Cleanup temporary uploads older than 24 hours
export async function cleanupTemporaryUploads(env: { R2_BUCKET: R2Bucket }, groupId?: string): Promise<number> {
  const bucket = getR2Bucket(env);
  const prefix = groupId ? `groups/${groupId}/temporary/` : 'groups/';
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  let deletedCount = 0;

  try {
    const listed = await bucket.list({ prefix });
    const toDelete: string[] = [];

    for (const obj of listed.objects) {
      if (obj.uploaded && obj.uploaded < cutoff) {
        toDelete.push(obj.key);
      }
    }

    if (toDelete.length > 0) {
      await bucket.delete(toDelete);
      deletedCount = toDelete.length;
      console.log(`[R2 Cleanup] Deleted ${deletedCount} temporary objects`);
    }
  } catch (error) {
    console.error('[R2 Cleanup] Error:', error);
  }

  return deletedCount;
}

// Delete all objects for a photo (original + thumbnail + metadata)
export async function deletePhotoObjects(
  env: { R2_BUCKET: R2Bucket },
  groupId: string,
  photoId: string
): Promise<void> {
  const bucket = getR2Bucket(env);
  const prefix = `groups/${groupId}/photos/${photoId}/`;
  const listed = await bucket.list({ prefix });

  if (listed.objects.length > 0) {
    await bucket.delete(listed.objects.map((obj) => obj.key));
  }
}