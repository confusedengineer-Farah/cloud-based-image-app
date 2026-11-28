// Thumbnail Generation using Sharp (WASM) in Cloudflare Workers

import sharp from 'sharp';
import { getR2Bucket } from '../r2/client';
import type { R2Bucket } from '@cloudflare/workers-types';

// Thumbnail configuration
export const THUMBNAIL_CONFIG = {
  maxDimension: 400,
  quality: 80,
  format: 'webp' as const,
  fit: 'inside' as const,
  withoutEnlargement: true,
};

// Process image and generate thumbnail
export async function generateThumbnail(
  env: { R2_BUCKET: R2Bucket },
  groupId: string,
  photoId: string,
  originalKey: string
): Promise<{ thumbnailKey: string; width: number; height: number; size: number }> {
  const bucket = getR2Bucket(env);

  // 1. Fetch original image from R2
  const originalObj = await bucket.get(originalKey);
  if (!originalObj) {
    throw new Error(`Original image not found: ${originalKey}`);
  }

  const originalBuffer = await originalObj.arrayBuffer();
  const originalData = new Uint8Array(originalBuffer);

  // 2. Process with Sharp
  const sharpInstance = sharp(originalData, { failOnError: false });

  // Get original metadata
  const metadata = await sharpInstance.metadata();
  const originalWidth = metadata.width || 0;
  const originalHeight = metadata.height || 0;

  // Generate thumbnail
  const thumbnailBuffer = await sharpInstance
    .rotate() // Auto-rotate based on EXIF
    .resize({
      width: THUMBNAIL_CONFIG.maxDimension,
      height: THUMBNAIL_CONFIG.maxDimension,
      fit: THUMBNAIL_CONFIG.fit,
      withoutEnlargement: THUMBNAIL_CONFIG.withoutEnlargement,
    })
    .webp({ quality: THUMBNAIL_CONFIG.quality })
    .toBuffer();

  // Get thumbnail dimensions
  const thumbMetadata = await sharp(thumbnailBuffer).metadata();
  const thumbnailWidth = thumbMetadata.width || 0;
  const thumbnailHeight = thumbMetadata.height || 0;
  const thumbnailSize = thumbnailBuffer.length;

  // 3. Upload thumbnail to R2
  const thumbnailKey = `groups/${groupId}/photos/${photoId}/thumbnail.webp`;
  await bucket.put(thumbnailKey, thumbnailBuffer, {
    httpMetadata: {
      contentType: 'image/webp',
      cacheControl: 'public, max-age=31536000, immutable', // 1 year
    },
  });

  // 4. Also store metadata JSON
  const metadataKey = `groups/${groupId}/photos/${photoId}/metadata.json`;
  const metadataJson = JSON.stringify({
    originalWidth,
    originalHeight,
    thumbnailWidth,
    thumbnailHeight,
    thumbnailSize,
    processedAt: new Date().toISOString(),
  });
  await bucket.put(metadataKey, metadataJson, {
    httpMetadata: {
      contentType: 'application/json',
    },
  });

  return {
    thumbnailKey,
    width: originalWidth,
    height: originalHeight,
    size: thumbnailSize,
  };
}

// Process multiple thumbnails (for batch)
export async function generateThumbnailsBatch(
  env: { R2_BUCKET: R2Bucket },
  items: Array<{ groupId: string; photoId: string; originalKey: string }>
): Promise<Array<{ photoId: string; success: boolean; thumbnailKey?: string; width?: number; height?: number; error?: string }>> {
  const results = [];

  for (const item of items) {
    try {
      const result = await generateThumbnail(env, item.groupId, item.photoId, item.originalKey);
      results.push({ photoId: item.photoId, success: true, ...result });
    } catch (error) {
      console.error(`[Thumbnail] Failed for ${item.photoId}:`, error);
      results.push({
        photoId: item.photoId,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return results;
}

// Verify thumbnail exists
export async function verifyThumbnail(
  env: { R2_BUCKET: R2Bucket },
  groupId: string,
  photoId: string
): Promise<boolean> {
  const bucket = getR2Bucket(env);
  const thumbnailKey = `groups/${groupId}/photos/${photoId}/thumbnail.webp`;
  const obj = await bucket.head(thumbnailKey);
  return obj !== null;
}

// Get thumbnail metadata
export async function getThumbnailMetadata(
  env: { R2_BUCKET: R2Bucket },
  groupId: string,
  photoId: string
): Promise<{ width: number; height: number; size: number } | null> {
  const bucket = getR2Bucket(env);
  const metadataKey = `groups/${groupId}/photos/${photoId}/metadata.json`;

  const obj = await bucket.get(metadataKey);
  if (!obj) return null;

  try {
    const text = await obj.text();
    return JSON.parse(text);
  } catch {
    return null;
  }
}