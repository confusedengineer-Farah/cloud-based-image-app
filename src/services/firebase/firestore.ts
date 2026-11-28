// Firestore Service - Database operations

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  writeBatch,
  runTransaction,
  DocumentSnapshot,
  QueryDocumentSnapshot,
  Firestore,
  CollectionReference,
  DocumentReference,
  QueryConstraint,
} from 'firebase/firestore';
import { app } from './config';
import {
  Group,
  Member,
  Invitation,
  Photo,
  Album,
  AlbumPhoto,
  CreateGroupRequest,
  CreateInvitationRequest,
  CreateAlbumRequest,
  UpdateAlbumRequest,
  Member as MemberType,
  UserRole,
  MembershipStatus,
  ProcessingStatus,
} from '@/types';

// Initialize Firestore
const db = getFirestore(app);

// Collection paths
const COLLECTIONS = {
  USERS: 'users',
  GROUPS: 'groups',
  MEMBERS: 'members',
  INVITATIONS: 'invitations',
  PHOTOS: 'photos',
  ALBUMS: 'albums',
  PHOTO_REFS: 'photoRefs',
} as const;

// Helper to get group-scoped collection references
const getGroupCollections = (groupId: string) => ({
  members: collection(db, COLLECTIONS.GROUPS, groupId, COLLECTIONS.MEMBERS),
  invitations: collection(db, COLLECTIONS.GROUPS, groupId, COLLECTIONS.INVITATIONS),
  photos: collection(db, COLLECTIONS.GROUPS, groupId, COLLECTIONS.PHOTOS),
  albums: collection(db, COLLECTIONS.GROUPS, groupId, COLLECTIONS.ALBUMS),
});

// Helper to convert Firestore Timestamp to Date
const timestampToDate = (timestamp: Timestamp | Date | string | undefined): Date | null => {
  if (!timestamp) return null;
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  if (timestamp instanceof Date) return timestamp;
  return new Date(timestamp);
};

// Helper to convert Date to Firestore Timestamp
const dateToTimestamp = (date: Date | string | number): Timestamp => {
  if (date instanceof Date) return Timestamp.fromDate(date);
  return Timestamp.fromDate(new Date(date));
};

// ============ USER OPERATIONS ============

export const createUserDocument = async (uid: string, data: {
  displayName: string;
  email: string;
  photoURL?: string;
}): Promise<void> => {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  await setDoc(userRef, {
    uid,
    displayName: data.displayName,
    email: data.email,
    photoURL: data.photoURL || null,
    createdAt: Timestamp.now(),
    lastLoginAt: Timestamp.now(),
    groupId: null,
  });
};

export const getUserDocument = async (uid: string) => {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  const snap = await getDoc(userRef);
  return snap.exists() ? snap.data() : null;
};

export const updateUserGroupId = async (uid: string, groupId: string): Promise<void> => {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  await updateDoc(userRef, { groupId });
};

export const updateUserLastLogin = async (uid: string): Promise<void> => {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  await updateDoc(userRef, { lastLoginAt: Timestamp.now() });
};

// ============ GROUP OPERATIONS ============

export const createGroup = async (adminUid: string, groupName: string): Promise<string> => {
  const groupId = crypto.randomUUID();
  const groupRef = doc(db, COLLECTIONS.GROUPS, groupId);

  const batch = writeBatch(db);

  // Create group document
  batch.set(groupRef, {
    groupId,
    groupName,
    adminUid,
    memberCount: 1,
    photoCount: 0,
    storageUsageBytes: 0,
    createdAt: Timestamp.now(),
    settings: {
      maxMembers: 5,
      allowMemberInvites: false,
      allowMemberAlbums: true,
    },
  });

  // Create admin member document
  const memberRef = doc(db, COLLECTIONS.GROUPS, groupId, COLLECTIONS.MEMBERS, adminUid);
  batch.set(memberRef, {
    uid: adminUid,
    role: 'ADMIN',
    joinedAt: Timestamp.now(),
    status: 'ACTIVE',
  });

  // Update user document with groupId
  const userRef = doc(db, COLLECTIONS.USERS, adminUid);
  batch.update(userRef, { groupId });

  await batch.commit();
  return groupId;
};

export const getGroup = async (groupId: string): Promise<Group | null> => {
  const groupRef = doc(db, COLLECTIONS.GROUPS, groupId);
  const snap = await getDoc(groupRef);
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    groupId: data.groupId,
    groupName: data.groupName,
    adminUid: data.adminUid,
    memberCount: data.memberCount,
    photoCount: data.photoCount,
    storageUsageBytes: data.storageUsageBytes,
    createdAt: timestampToDate(data.createdAt) || new Date(),
    settings: data.settings,
  };
};

export const updateGroup = async (groupId: string, data: Partial<Group>): Promise<void> => {
  const groupRef = doc(db, COLLECTIONS.GROUPS, groupId);
  await updateDoc(groupRef, data);
};

export const incrementGroupPhotoCount = async (groupId: string, delta: number): Promise<void> => {
  const groupRef = doc(db, COLLECTIONS.GROUPS, groupId);
  await updateDoc(groupRef, {
    photoCount: { increment: delta } as any, // Firestore FieldValue
  });
};

export const incrementGroupStorageUsage = async (groupId: string, delta: number): Promise<void> => {
  const groupRef = doc(db, COLLECTIONS.GROUPS, groupId);
  await updateDoc(groupRef, {
    storageUsageBytes: { increment: delta } as any,
  });
};

// ============ MEMBER OPERATIONS ============

export const getMember = async (groupId: string, uid: string): Promise<Member | null> => {
  const collections = getGroupCollections(groupId);
  const memberRef = doc(collections.members, uid);
  const snap = await getDoc(memberRef);
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    uid: data.uid,
    role: data.role,
    joinedAt: timestampToDate(data.joinedAt) || new Date(),
    status: data.status,
    invitedBy: data.invitedBy,
  };
};

export const getMembers = async (groupId: string): Promise<Member[]> => {
  const collections = getGroupCollections(groupId);
  const q = query(collections.members, where('status', '==', 'ACTIVE'), orderBy('joinedAt', 'asc'));
  const snap = await getDocs(q);

  return snap.docs.map(doc => {
    const data = doc.data();
    return {
      uid: data.uid,
      role: data.role,
      joinedAt: timestampToDate(data.joinedAt) || new Date(),
      status: data.status,
      invitedBy: data.invitedBy,
    };
  });
};

export const addMember = async (
  groupId: string,
  uid: string,
  role: UserRole = 'MEMBER',
  invitedBy: string
): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const memberRef = doc(collections.members, uid);

  const batch = writeBatch(db);

  batch.set(memberRef, {
    uid,
    role,
    joinedAt: Timestamp.now(),
    status: 'ACTIVE',
    invitedBy,
  });

  // Increment member count
  const groupRef = doc(db, COLLECTIONS.GROUPS, groupId);
  batch.update(groupRef, { memberCount: { increment: 1 } as any });

  // Update user document
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  batch.update(userRef, { groupId });

  await batch.commit();
};

export const removeMember = async (groupId: string, uid: string): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const memberRef = doc(collections.members, uid);

  const batch = writeBatch(db);

  batch.update(memberRef, { status: 'REMOVED' });
  batch.update(doc(db, COLLECTIONS.GROUPS, groupId), { memberCount: { increment: -1 } as any });
  batch.update(doc(db, COLLECTIONS.USERS, uid), { groupId: null });

  await batch.commit();
};

export const updateMemberRole = async (groupId: string, uid: string, role: UserRole): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const memberRef = doc(collections.members, uid);
  await updateDoc(memberRef, { role });
};

// ============ INVITATION OPERATIONS ============

import { createHash } from 'crypto';

// Hash token for storage
const hashToken = (token: string): string => {
  return createHash('sha256').update(token).digest('hex');
};

export const createInvitation = async (
  groupId: string,
  email: string,
  invitedBy: string
): Promise<{ invitationId: string; token: string; expiresAt: Date }> => {
  const invitationId = crypto.randomUUID();
  const token = crypto.randomUUID(); // Plain token for sharing
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const collections = getGroupCollections(groupId);
  const invitationRef = doc(collections.invitations, invitationId);

  await setDoc(invitationRef, {
    invitationId,
    email: email.toLowerCase(),
    tokenHash,
    invitedBy,
    role: 'MEMBER',
    createdAt: Timestamp.now(),
    expiresAt: dateToTimestamp(expiresAt),
    status: 'PENDING',
    acceptedAt: null,
    acceptedByUid: null,
  });

  return { invitationId, token, expiresAt };
};

export const getInvitationByToken = async (groupId: string, token: string) => {
  const collections = getGroupCollections(groupId);
  const tokenHash = hashToken(token);
  const q = query(
    collections.invitations,
    where('tokenHash', '==', tokenHash),
    where('status', '==', 'PENDING')
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;

  const docSnap = snap.docs[0];
  const data = docSnap.data();
  return {
    invitationId: data.invitationId,
    email: data.email,
    invitedBy: data.invitedBy,
    role: data.role,
    createdAt: timestampToDate(data.createdAt),
    expiresAt: timestampToDate(data.expiresAt),
    status: data.status,
  };
};

export const getInvitations = async (groupId: string): Promise<Invitation[]> => {
  const collections = getGroupCollections(groupId);
  const q = query(collections.invitations, orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);

  return snap.docs.map(doc => {
    const data = doc.data();
    return {
      invitationId: data.invitationId,
      email: data.email,
      tokenHash: data.tokenHash,
      invitedBy: data.invitedBy,
      role: data.role,
      createdAt: timestampToDate(data.createdAt) || new Date(),
      expiresAt: timestampToDate(data.expiresAt) || new Date(),
      status: data.status,
      acceptedAt: timestampToDate(data.acceptedAt),
      acceptedByUid: data.acceptedByUid,
    };
  });
};

export const acceptInvitation = async (
  groupId: string,
  token: string,
  uid: string
): Promise<{ groupId: string; role: UserRole } | null> => {
  const collections = getGroupCollections(groupId);
  const tokenHash = hashToken(token);

  const q = query(
    collections.invitations,
    where('tokenHash', '==', tokenHash),
    where('status', '==', 'PENDING')
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;

  const invitationDoc = snap.docs[0];
  const invitationData = invitationDoc.data();

  // Check expiry
  const expiresAt = timestampToDate(invitationData.expiresAt);
  if (expiresAt && expiresAt < new Date()) {
    await updateDoc(invitationDoc.ref, { status: 'EXPIRED' });
    return null;
  }

  const batch = writeBatch(db);

  // Update invitation
  batch.update(invitationDoc.ref, {
    status: 'ACCEPTED',
    acceptedAt: Timestamp.now(),
    acceptedByUid: uid,
  });

  // Add member
  const memberRef = doc(collections.members, uid);
  batch.set(memberRef, {
    uid,
    role: invitationData.role,
    joinedAt: Timestamp.now(),
    status: 'ACTIVE',
    invitedBy: invitationData.invitedBy,
  });

  // Increment group member count
  const groupRef = doc(db, COLLECTIONS.GROUPS, groupId);
  batch.update(groupRef, { memberCount: { increment: 1 } as any });

  // Update user document
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  batch.update(userRef, { groupId });

  await batch.commit();

  return { groupId, role: invitationData.role };
};

export const revokeInvitation = async (groupId: string, invitationId: string): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const invitationRef = doc(collections.invitations, invitationId);
  await updateDoc(invitationRef, { status: 'REVOKED' });
};

export const checkPendingInvitation = async (groupId: string, email: string): Promise<boolean> => {
  const collections = getGroupCollections(groupId);
  const q = query(
    collections.invitations,
    where('email', '==', email.toLowerCase()),
    where('status', '==', 'PENDING')
  );
  const snap = await getDocs(q);
  return !snap.empty;
};

// ============ PHOTO OPERATIONS ============

export const createPhotoDocument = async (
  groupId: string,
  photoData: Omit<Photo, 'photoId' | 'createdAt' | 'albumRefs' | 'deletedAt' | 'processingError'>
): Promise<string> => {
  const photoId = crypto.randomUUID();
  const collections = getGroupCollections(groupId);
  const photoRef = doc(collections.photos, photoId);

  await setDoc(photoRef, {
    ...photoData,
    photoId,
    createdAt: Timestamp.now(),
    albumRefs: [],
    deletedAt: null,
    processingError: null,
  });

  return photoId;
};

export const getPhoto = async (groupId: string, photoId: string): Promise<Photo | null> => {
  const collections = getGroupCollections(groupId);
  const photoRef = doc(collections.photos, photoId);
  const snap = await getDoc(photoRef);
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    photoId: data.photoId,
    uploaderUid: data.uploaderUid,
    originalObjectKey: data.originalObjectKey,
    thumbnailObjectKey: data.thumbnailObjectKey,
    originalFileName: data.originalFileName,
    mimeType: data.mimeType,
    width: data.width,
    height: data.height,
    fileSizeBytes: data.fileSizeBytes,
    createdAt: timestampToDate(data.createdAt) || new Date(),
    processingStatus: data.processingStatus,
    albumRefs: data.albumRefs || [],
    deletedAt: timestampToDate(data.deletedAt),
    processingError: data.processingError,
  };
};

export const getPhotos = async (
  groupId: string,
  options: {
    limit?: number;
    cursor?: string;
    sort?: 'newest' | 'oldest';
    status?: ProcessingStatus;
  } = {}
): Promise<{ photos: Photo[]; nextCursor: string | null; hasMore: boolean }> => {
  const { limit: limitCount = 20, cursor, sort = 'newest', status } = options;
  const collections = getGroupCollections(groupId);

  const constraints: QueryConstraint[] = [
    orderBy('createdAt', sort === 'newest' ? 'desc' : 'asc'),
    limit(limitCount + 1), // Fetch one extra to check hasMore
  ];

  if (status) {
    constraints.unshift(where('processingStatus', '==', status));
  }

  if (cursor) {
    const cursorDoc = await getDoc(doc(collections.photos, cursor));
    if (cursorDoc.exists()) {
      constraints.push(startAfter(cursorDoc));
    }
  }

  const q = query(collections.photos, ...constraints);
  const snap = await getDocs(q);

  const photos = snap.docs.slice(0, limitCount).map(doc => {
    const data = doc.data();
    return {
      photoId: data.photoId,
      uploaderUid: data.uploaderUid,
      originalObjectKey: data.originalObjectKey,
      thumbnailObjectKey: data.thumbnailObjectKey,
      originalFileName: data.originalFileName,
      mimeType: data.mimeType,
      width: data.width,
      height: data.height,
      fileSizeBytes: data.fileSizeBytes,
      createdAt: timestampToDate(data.createdAt) || new Date(),
      processingStatus: data.processingStatus,
      albumRefs: data.albumRefs || [],
      deletedAt: timestampToDate(data.deletedAt),
      processingError: data.processingError,
    };
  });

  const hasMore = snap.docs.length > limitCount;
  const nextCursor = hasMore ? snap.docs[limitCount - 1].id : null;

  return { photos, nextCursor, hasMore };
};

export const updatePhotoProcessingStatus = async (
  groupId: string,
  photoId: string,
  status: ProcessingStatus,
  thumbnailObjectKey?: string,
  error?: string
): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const photoRef = doc(collections.photos, photoId);

  const updates: Record<string, any> = { processingStatus: status };
  if (thumbnailObjectKey) updates.thumbnailObjectKey = thumbnailObjectKey;
  if (error) updates.processingError = error;
  if (status === 'READY') updates.width = updates.width; // Ensure dimensions are set

  await updateDoc(photoRef, updates);
};

export const addPhotoToAlbumRefs = async (
  groupId: string,
  photoId: string,
  albumId: string
): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const photoRef = doc(collections.photos, photoId);
  await updateDoc(photoRef, {
    albumRefs: { arrayUnion: albumId } as any,
  });
};

export const removePhotoFromAlbumRefs = async (
  groupId: string,
  photoId: string,
  albumId: string
): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const photoRef = doc(collections.photos, photoId);
  await updateDoc(photoRef, {
    albumRefs: { arrayRemove: albumId } as any,
  });
};

export const softDeletePhoto = async (groupId: string, photoId: string): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const photoRef = doc(collections.photos, photoId);
  await updateDoc(photoRef, {
    deletedAt: Timestamp.now(),
    processingStatus: 'FAILED', // Prevent further processing
  });
};

export const getPhotoCount = async (groupId: string): Promise<number> => {
  const collections = getGroupCollections(groupId);
  const q = query(collections.photos, where('deletedAt', '==', null));
  const snap = await getDocs(q);
  return snap.size;
};

// ============ ALBUM OPERATIONS ============

export const createAlbum = async (
  groupId: string,
  createdBy: string,
  data: CreateAlbumRequest
): Promise<string> => {
  const albumId = crypto.randomUUID();
  const collections = getGroupCollections(groupId);
  const albumRef = doc(collections.albums, albumId);

  const batch = writeBatch(db);

  batch.set(albumRef, {
    albumId,
    name: data.name,
    description: data.description || '',
    coverPhotoId: data.coverPhotoId || null,
    createdBy,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    photoCount: 0,
  });

  await batch.commit();
  return albumId;
};

export const getAlbum = async (groupId: string, albumId: string): Promise<Album | null> => {
  const collections = getGroupCollections(groupId);
  const albumRef = doc(collections.albums, albumId);
  const snap = await getDoc(albumRef);
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    albumId: data.albumId,
    name: data.name,
    description: data.description,
    coverPhotoId: data.coverPhotoId,
    createdBy: data.createdBy,
    createdAt: timestampToDate(data.createdAt) || new Date(),
    updatedAt: timestampToDate(data.updatedAt) || new Date(),
    photoCount: data.photoCount,
  };
};

export const getAlbums = async (groupId: string): Promise<Album[]> => {
  const collections = getGroupCollections(groupId);
  const q = query(collections.albums, orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);

  return snap.docs.map(doc => {
    const data = doc.data();
    return {
      albumId: data.albumId,
      name: data.name,
      description: data.description,
      coverPhotoId: data.coverPhotoId,
      createdBy: data.createdBy,
      createdAt: timestampToDate(data.createdAt) || new Date(),
      updatedAt: timestampToDate(data.updatedAt) || new Date(),
      photoCount: data.photoCount,
    };
  });
};

export const updateAlbum = async (
  groupId: string,
  albumId: string,
  data: UpdateAlbumRequest
): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const albumRef = doc(collections.albums, albumId);
  await updateDoc(albumRef, {
    ...data,
    updatedAt: Timestamp.now(),
  });
};

export const deleteAlbum = async (groupId: string, albumId: string): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const albumRef = doc(collections.albums, albumId);

  // First remove all photo references
  const photoRefsRef = collection(collections.albums, albumId, COLLECTIONS.PHOTO_REFS);
  const photoRefsSnap = await getDocs(photoRefsRef);

  const batch = writeBatch(db);

  photoRefsSnap.docs.forEach(docSnap => {
    batch.delete(docSnap.ref);
  });

  // Delete album
  batch.delete(albumRef);

  await batch.commit();
};

export const addPhotoToAlbum = async (
  groupId: string,
  albumId: string,
  photoId: string,
  addedBy: string
): Promise<void> => {
  const collections = getGroupCollections(groupId);
  const photoRefRef = doc(collections.albums, albumId, COLLECTIONS.PHOTO_REFS, photoId);

  const batch = writeBatch(db);

  batch.set(photoRefRef, {
    photoId,
    addedAt: Timestamp.now(),
    addedBy,
  });

  // Increment album photo count
  const albumRef = doc(collections.albums, albumId);
  batch.update(albumRef, {
    photoCount: { increment: 1 } as any,
    updatedAt: Timestamp.now(),
  });

  // Add album ref to photo
  const photoRef = doc(collections.photos, photoId);
  batch.update(photoRef, {
    albumRefs: { arrayUnion: albumId } as any,
  });

  await batch.commit();
};

export const removePhotoFromAlbum = async (
  groupId: string,
  albumId: string,
  photoId: string
): Promise<void> => {
  const collections = getGroupCollections(groupId);

  const batch = writeBatch(db);

  // Remove photo reference
  const photoRefRef = doc(collections.albums, albumId, COLLECTIONS.PHOTO_REFS, photoId);
  batch.delete(photoRefRef);

  // Decrement album photo count
  const albumRef = doc(collections.albums, albumId);
  batch.update(albumRef, {
    photoCount: { increment: -1 } as any,
    updatedAt: Timestamp.now(),
  });

  // Remove album ref from photo
  const photoRef = doc(collections.photos, photoId);
  batch.update(photoRef, {
    albumRefs: { arrayRemove: albumId } as any,
  });

  await batch.commit();
};

export const getAlbumPhotos = async (
  groupId: string,
  albumId: string,
  options: { limit?: number; cursor?: string } = {}
): Promise<{ photos: AlbumPhoto[]; nextCursor: string | null; hasMore: boolean }> => {
  const { limit: limitCount = 20, cursor } = options;
  const collections = getGroupCollections(groupId);

  const photoRefsRef = collection(collections.albums, albumId, COLLECTIONS.PHOTO_REFS);

  const constraints: QueryConstraint[] = [
    orderBy('addedAt', 'desc'),
    limit(limitCount + 1),
  ];

  if (cursor) {
    const cursorDoc = await getDoc(doc(photoRefsRef, cursor));
    if (cursorDoc.exists()) {
      constraints.push(startAfter(cursorDoc));
    }
  }

  const q = query(photoRefsRef, ...constraints);
  const snap = await getDocs(q);

  // Get photo details for each ref
  const photos: AlbumPhoto[] = [];
  for (const docSnap of snap.docs.slice(0, limitCount)) {
    const refData = docSnap.data();
    const photo = await getPhoto(groupId, refData.photoId);
    if (photo && !photo.deletedAt) {
      photos.push({
        photoId: photo.photoId,
        addedAt: timestampToDate(refData.addedAt) || new Date(),
        addedBy: refData.addedBy,
        thumbnailUrl: '', // Will be filled by caller with presigned URL
        width: photo.width,
        height: photo.height,
      });
    }
  }

  const hasMore = snap.docs.length > limitCount;
  const nextCursor = hasMore ? snap.docs[limitCount - 1].id : null;

  return { photos, nextCursor, hasMore };
};

export const getAlbumPhotoCount = async (groupId: string, albumId: string): Promise<number> => {
  const collections = getGroupCollections(groupId);
  const photoRefsRef = collection(collections.albums, albumId, COLLECTIONS.PHOTO_REFS);
  const snap = await getDocs(photoRefsRef);
  return snap.size;
};