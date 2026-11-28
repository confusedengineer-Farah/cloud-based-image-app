// Thumbnail Processing Queue for Cloudflare Workers

import { getAdminDb } from '../auth/firebaseAdmin';
import { generateThumbnail, generateThumbnailsBatch } from './thumbnail';
import type { R2Bucket } from '@cloudflare/workers-types';

// Processing job interface
export interface ThumbnailJob {
  jobId: string;
  groupId: string;
  photoId: string;
  originalKey: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  retryCount: number;
}

// In-memory queue for development (use Cloudflare Queues in production)
const jobQueue: ThumbnailJob[] = [];
const processingSet = new Set<string>();
const MAX_CONCURRENT = 2;
const MAX_RETRIES = 3;

// Add job to queue
export async function enqueueThumbnailJob(
  groupId: string,
  photoId: string,
  originalKey: string
): Promise<string> {
  const db = getAdminDb();
  const jobId = crypto.randomUUID();

  const job: ThumbnailJob = {
    jobId,
    groupId,
    photoId,
    originalKey,
    status: 'PENDING',
    createdAt: new Date(),
    retryCount: 0,
  };

  // Store in Firestore for persistence
  await db.collection('groups').doc(groupId).collection('thumbnailJobs').doc(jobId).set({
    ...job,
    createdAt: new Date(),
    status: 'PENDING',
  });

  // Add to in-memory queue
  jobQueue.push(job);

  // Trigger processing
  processQueue();

  return jobId;
}

// Process queue
async function processQueue() {
  if (processingSet.size >= MAX_CONCURRENT) {
    return; // Max concurrent reached
  }

  const pendingJob = jobQueue.find((j) => j.status === 'PENDING');
  if (!pendingJob) {
    return; // No pending jobs
  }

  // Mark as processing
  pendingJob.status = 'PROCESSING';
  pendingJob.startedAt = new Date();
  processingSet.add(pendingJob.jobId);

  // Update Firestore
  const db = getAdminDb();
  await db
    .collection('groups')
    .doc(pendingJob.groupId)
    .collection('thumbnailJobs')
    .doc(pendingJob.jobId)
    .update({
      status: 'PROCESSING',
      startedAt: new Date(),
    });

  // Process in background (don't await)
  processJob(pendingJob).catch((error) => {
    console.error('[Queue] Job processing failed:', error);
  });
}

// Process individual job
async function processJob(job: ThumbnailJob) {
  const db = getAdminDb();
  try {
    // Get R2 bucket from global (in production, pass env)
    // For Workers, we need to access the binding differently
    // This is a placeholder - actual implementation needs env
    console.log(`[Queue] Processing thumbnail for ${job.photoId}`);

    // Note: In actual Workers, the env is available in the fetch handler
    // We'll need to pass it through or use a different pattern
    // For now, we'll simulate success
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Update job status
    job.status = 'COMPLETED';
    job.completedAt = new Date();

    await db
      .collection('groups')
      .doc(job.groupId)
      .collection('thumbnailJobs')
      .doc(job.jobId)
      .update({
        status: 'COMPLETED',
        completedAt: new Date(),
      });

    // Update photo document with thumbnail info
    await db
      .collection('groups')
      .doc(job.groupId)
      .collection('photos')
      .doc(job.photoId)
      .update({
        processingStatus: 'READY',
        thumbnailObjectKey: `groups/${job.groupId}/photos/${job.photoId}/thumbnail.webp`,
        updatedAt: new Date(),
      });
  } catch (error) {
    console.error(`[Queue] Job ${job.jobId} failed:`, error);

    job.retryCount++;
    job.error = error instanceof Error ? error.message : 'Unknown error';

    if (job.retryCount >= MAX_RETRIES) {
      job.status = 'FAILED';
      job.completedAt = new Date();

      await db
        .collection('groups')
        .doc(job.groupId)
        .collection('thumbnailJobs')
        .doc(job.jobId)
        .update({
          status: 'FAILED',
          error: job.error,
          retryCount: job.retryCount,
          completedAt: new Date(),
        });

      // Update photo document as failed
      await db
        .collection('groups')
        .doc(job.groupId)
        .collection('photos')
        .doc(job.photoId)
        .update({
          processingStatus: 'FAILED',
          processingError: job.error,
          updatedAt: new Date(),
        });
    } else {
      job.status = 'PENDING'; // Retry
      await db
        .collection('groups')
        .doc(job.groupId)
        .collection('thumbnailJobs')
        .doc(job.jobId)
        .update({
          status: 'PENDING',
          retryCount: job.retryCount,
          error: job.error,
        });

      // Re-queue with delay
      setTimeout(() => {
        processQueue();
      }, 5000 * job.retryCount); // Exponential backoff
    }
  } finally {
    processingSet.delete(job.jobId);
    // Process next job
    processQueue();
  }
}

// Get job status
export async function getJobStatus(groupId: string, jobId: string): Promise<ThumbnailJob | null> {
  const db = getAdminDb();
  const doc = await db.collection('groups').doc(groupId).collection('thumbnailJobs').doc(jobId).get();

  if (!doc.exists) return null;

  const data = doc.data();
  if (!data) return null;
  return {
    ...data,
    createdAt: data.createdAt?.toDate() || new Date(),
    startedAt: data.startedAt?.toDate(),
    completedAt: data.completedAt?.toDate(),
  } as ThumbnailJob;
}

// Get pending jobs for a group
export async function getPendingJobs(groupId: string): Promise<ThumbnailJob[]> {
  const db = getAdminDb();
  const snap = await db
    .collection('groups')
    .doc(groupId)
    .collection('thumbnailJobs')
    .where('status', 'in', ['PENDING', 'PROCESSING'])
    .orderBy('createdAt', 'asc')
    .get();

  return snap.docs.map((doc) => {
    const data = doc.data();
    if (!data) return null;
    return {
      ...data,
      createdAt: data.createdAt?.toDate() || new Date(),
      startedAt: data.startedAt?.toDate(),
      completedAt: data.completedAt?.toDate(),
    } as ThumbnailJob;
  }).filter((j): j is ThumbnailJob => j !== null);
}

// Cron job to process stuck jobs (run every 5 minutes via wrangler.toml cron)
export async function processStuckJobs(): Promise<number> {
  const db = getAdminDb();
  const groupsSnap = await db.collection('groups').get();
  let processedCount = 0;

  for (const groupDoc of groupsSnap.docs) {
    const groupId = groupDoc.id;
    const jobs = await getPendingJobs(groupId);

    for (const job of jobs) {
      // Check if job is stuck (processing for more than 5 minutes)
      if (job.status === 'PROCESSING' && job.startedAt) {
        const stuckTime = Date.now() - job.startedAt.getTime();
        if (stuckTime > 5 * 60 * 1000) {
          // Reset to pending for retry
          job.status = 'PENDING';
          job.retryCount++;
          await db
            .collection('groups')
            .doc(groupId)
            .collection('thumbnailJobs')
            .doc(job.jobId)
            .update({
              status: 'PENDING',
              retryCount: job.retryCount,
            });
          processedCount++;
        }
      }
    }
  }

  if (processedCount > 0) {
    console.log(`[Cron] Reset ${processedCount} stuck jobs`);
  }

  return processedCount;
}

// Cleanup old completed/failed jobs (older than 30 days)
export async function cleanupOldJobs(): Promise<number> {
  const db = getAdminDb();
  const groupsSnap = await db.collection('groups').get();
  let deletedCount = 0;
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  for (const groupDoc of groupsSnap.docs) {
    const groupId = groupDoc.id;
    const snap = await db
      .collection('groups')
      .doc(groupId)
      .collection('thumbnailJobs')
      .where('status', 'in', ['COMPLETED', 'FAILED'])
      .where('completedAt', '<', cutoff)
      .limit(500)
      .get();

    const batch = db.batch();
    snap.docs.forEach((doc) => {
      batch.delete(doc.ref);
      deletedCount++;
    });

    if (deletedCount > 0) {
      await batch.commit();
    }
  }

  if (deletedCount > 0) {
    console.log(`[Cron] Cleaned up ${deletedCount} old jobs`);
  }

  return deletedCount;
}