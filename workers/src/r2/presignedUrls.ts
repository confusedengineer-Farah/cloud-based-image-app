// Presigned URL Generation for R2 using AWS SDK v3

import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { R2Bucket } from '@cloudflare/workers-types';

// R2 S3-compatible client configuration
function createR2Client(accountId: string, accessKeyId: string, secretAccessKey: string, bucketName: string): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

// Get R2 credentials from environment
function getR2Credentials() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME || 'private-friends-photos';

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Missing R2 credentials. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY as secrets.'
    );
  }

  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

// Singleton R2 client
let r2Client: S3Client | null = null;
let r2BucketName: string | null = null;

function getR2Client(): { client: S3Client; bucketName: string } {
  if (!r2Client) {
    const creds = getR2Credentials();
    r2Client = createR2Client(creds.accountId, creds.accessKeyId, creds.secretAccessKey, creds.bucketName);
    r2BucketName = creds.bucketName;
  }
  return { client: r2Client, bucketName: r2BucketName! };
}

// Generate presigned PUT URL for direct upload
export async function generatePresignedPutUrl(
  key: string,
  options: {
    expiresIn?: number; // seconds, max 604800 (7 days)
    contentType?: string;
    contentLength?: number;
    metadata?: Record<string, string>;
  } = {}
): Promise<{ url: string; expiresAt: Date }> {
  const { client, bucketName } = getR2Client();
  const { expiresIn = 300, contentType, contentLength, metadata } = options; // 5 min default

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    ContentType: contentType,
    ContentLength: contentLength,
    Metadata: metadata,
  });

  const url = await getSignedUrl(client, command, { expiresIn });

  return {
    url,
    expiresAt: new Date(Date.now() + expiresIn * 1000),
  };
}

// Generate presigned GET URL for download
export async function generatePresignedGetUrl(
  key: string,
  options: {
    expiresIn?: number; // seconds, max 604800 (7 days)
    responseContentDisposition?: string;
    responseContentType?: string;
  } = {}
): Promise<{ url: string; expiresAt: Date }> {
  const { client, bucketName } = getR2Client();
  const { expiresIn = 600, responseContentDisposition, responseContentType } = options; // 10 min default

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
    ResponseContentDisposition: responseContentDisposition,
    ResponseContentType: responseContentType,
  });

  const url = await getSignedUrl(client, command, { expiresIn });

  return {
    url,
    expiresAt: new Date(Date.now() + expiresIn * 1000),
  };
}

// Verify object exists and get metadata
export async function verifyObjectExists(key: string): Promise<{
  exists: boolean;
  contentLength?: number;
  contentType?: string;
  lastModified?: Date;
  metadata?: Record<string, string>;
}> {
  const { client, bucketName } = getR2Client();

  try {
    const command = new HeadObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    const response = await client.send(command);

    return {
      exists: true,
      contentLength: response.ContentLength,
      contentType: response.ContentType,
      lastModified: response.LastModified,
      metadata: response.Metadata,
    };
  } catch (error: any) {
    if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
      return { exists: false };
    }
    throw error;
  }
}

// Delete object
export async function deleteObject(key: string): Promise<void> {
  const { client, bucketName } = getR2Client();

  // For delete, we need to use the bucket binding directly in Workers
  // This function is for reference - actual delete uses R2 binding
  console.warn('[R2] Use R2 binding directly for delete operations in Workers');
}

// Generate object key for photo
export function generatePhotoObjectKey(groupId: string, photoId: string, fileName: string, isThumbnail = false): string {
  const extension = fileName.split('.').pop()?.toLowerCase() || 'jpg';
  const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');

  if (isThumbnail) {
    return `groups/${groupId}/photos/${photoId}/thumbnail.webp`;
  }

  return `groups/${groupId}/photos/${photoId}/original.${extension}`;
}

// Generate temporary upload key
export function generateTemporaryUploadKey(groupId: string, uploadId: string, fileName: string): string {
  const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `groups/${groupId}/temporary/${uploadId}/${sanitizedName}`;
}

// Parse photo ID from object key
export function parsePhotoIdFromKey(key: string): string | null {
  const match = key.match(/groups\/[^/]+\/photos\/([^/]+)\//);
  return match ? match[1] : null;
}

// Parse group ID from object key
export function parseGroupIdFromKey(key: string): string | null {
  const match = key.match(/groups\/([^/]+)\//);
  return match ? match[1] : null;
}