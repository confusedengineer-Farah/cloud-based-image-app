# Private Cloud Photo Sharing Application - Design Document

## 1. Complete System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         MOBILE APPLICATION (React Native + Expo)             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   Auth      │  │  Gallery    │  │  Albums     │  │  Upload     │        │
│  │  Screens    │  │  Screens    │  │  Screens    │  │  Screens    │        │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘        │
│         │                │                │                │                │
│         └────────────────┼────────────────┼────────────────┘                │
│                          ▼                                                │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    SERVICE LAYER (TypeScript)                        │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │   │
│  │  │Firebase  │  │Cloudflare│  │ Database │  │ Storage  │            │   │
│  │  │ Auth     │  │ API      │  │ (Firestore)│  │ (R2)    │            │   │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘            │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTPS (Firebase ID Token)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      CLOUDFLARE WORKERS (API Gateway)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   Auth      │  │  Permissions│  │   R2        │  │  Image      │        │
│  │   Verify    │  │  Engine     │  │  Operations │  │  Processing │        │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘        │
│         │                │                │                │                │
│         └────────────────┼────────────────┼────────────────┘                │
│                          ▼                                                │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    CLOUDFLARE R2 (Private Bucket)                    │   │
│  │  groups/{groupId}/photos/{photoId}/original.{ext}                    │   │
│  │  groups/{groupId}/photos/{photoId}/thumbnail.webp                    │   │
│  │  groups/{groupId}/temporary/{uploadId}                               │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ Firebase Admin SDK
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      FIREBASE (Auth + Firestore)                             │
│  ┌─────────────┐  ┌─────────────────────────────────────────────────────┐   │
│  │  Firebase   │  │                  Cloud Firestore                     │   │
│  │  Auth       │  │  users/{uid}                                         │   │
│  │             │  │  groups/{groupId}                                    │   │
│  │             │  │  groups/{groupId}/members/{uid}                      │   │
│  │             │  │  groups/{groupId}/invitations/{invitationId}         │   │
│  │             │  │  groups/{groupId}/photos/{photoId}                   │   │
│  │             │  │  groups/{groupId}/albums/{albumId}                   │   │
│  │             │  │  groups/{groupId}/albums/{albumId}/photoRefs/{photoId}│  │
│  └─────────────┘  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Architecture Decision: Hybrid Firebase + Cloudflare

**Why this architecture?**
- **Firebase Auth**: Battle-tested authentication with Google/Email providers, session management, token refresh
- **Firestore**: Real-time listeners for gallery updates, flexible document model for albums/photos
- **Cloudflare R2**: S3-compatible, zero egress fees, generous free tier (10GB storage, 1M Class A/B operations)
- **Cloudflare Workers**: Edge compute for token verification, presigned URL generation, image processing orchestration

**Trade-offs:**
| Aspect | Benefit | Cost/Complexity |
|--------|---------|-----------------|
| Separate Auth & Storage | Security isolation, no credentials in app | Extra network hop for every operation |
| Workers as API Gateway | Centralized auth/permission checks | Cold starts (~50-100ms), Worker limits |
| R2 for images | Cost-effective, no egress charges | Requires presigned URL flow |
| Firestore for metadata | Real-time updates, queries | Read/write costs at scale |

---

## 2. Firebase Database Design

### Collections Structure

```
firestore/
├── users/{uid}
│   ├── uid: string
│   ├── displayName: string
│   ├── email: string
│   ├── photoURL: string
│   ├── createdAt: Timestamp
│   └── lastLoginAt: Timestamp
│
├── groups/{groupId}
│   ├── groupId: string
│   ├── groupName: string
│   ├── adminUid: string
│   ├── memberCount: number
│   ├── photoCount: number
│   ├── storageUsageBytes: number
│   └── createdAt: Timestamp
│
├── groups/{groupId}/members/{uid}
│   ├── uid: string
│   ├── role: 'ADMIN' | 'MEMBER'
│   ├── joinedAt: Timestamp
│   └── status: 'ACTIVE' | 'PENDING' | 'REMOVED'
│
├── groups/{groupId}/invitations/{invitationId}
│   ├── invitationId: string
│   ├── email: string
│   ├── invitedBy: string
│   ├── role: 'MEMBER'
│   ├── status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED'
│   ├── createdAt: Timestamp
│   ├── expiresAt: Timestamp
│   └── token: string (secure random)
│
├── groups/{groupId}/photos/{photoId}
│   ├── photoId: string
│   ├── uploaderUid: string
│   ├── originalObjectKey: string
│   ├── thumbnailObjectKey: string
│   ├── originalFileName: string
│   ├── mimeType: string
│   ├── width: number
│   ├── height: number
│   ├── fileSizeBytes: number
│   ├── createdAt: Timestamp
│   ├── processingStatus: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED'
│   └── albumRefs: string[] (albumIds this photo belongs to)
│
├── groups/{groupId}/albums/{albumId}
│   ├── albumId: string
│   ├── name: string
│   ├── description: string
│   ├── coverPhotoId: string | null
│   ├── createdBy: string
│   ├── createdAt: Timestamp
│   ├── updatedAt: Timestamp
│   └── photoCount: number
│
└── groups/{groupId}/albums/{albumId}/photoRefs/{photoId}
    ├── photoId: string
    ├── addedAt: Timestamp
    └── addedBy: string
```

### Composite Indexes Required

```json
// firestore.indexes.json
{
  "indexes": [
    {
      "collectionGroup": "photos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "createdAt", "order": "DESCENDING" },
        { "fieldPath": "processingStatus", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "photos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "createdAt", "order": "ASCENDING" },
        { "fieldPath": "processingStatus", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "albums",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "photoRefs",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "addedAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

### Security Rules (Firestore)

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function getUserData() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }
    
    function isGroupMember(groupId) {
      return exists(/databases/$(database)/documents/groups/$(groupId)/members/$(request.auth.uid)) &&
             get(/databases/$(database)/documents/groups/$(groupId)/members/$(request.auth.uid)).data.status == 'ACTIVE';
    }
    
    function isGroupAdmin(groupId) {
      return isGroupMember(groupId) &&
             get(/databases/$(database)/documents/groups/$(groupId)/members/$(request.auth.uid)).data.role == 'ADMIN';
    }
    
    function getGroupData(groupId) {
      return get(/databases/$(database)/documents/groups/$(groupId)).data;
    }

    // Users - own document only
    match /users/{uid} {
      allow read, write: if isAuthenticated() && request.auth.uid == uid;
    }

    // Groups
    match /groups/{groupId} {
      allow read: if isAuthenticated() && isGroupMember(groupId);
      allow create: if isAuthenticated() && 
        request.resource.data.adminUid == request.auth.uid &&
        request.resource.data.memberCount == 1;
      allow update: if isAuthenticated() && isGroupAdmin(groupId) &&
        request.resource.data.adminUid == resource.data.adminUid &&
        request.resource.data.memberCount <= 5;
      allow delete: if false; // Never delete group
    }

    // Members
    match /groups/{groupId}/members/{uid} {
      allow read: if isAuthenticated() && isGroupMember(groupId);
      allow create: if isAuthenticated() && isGroupAdmin(groupId) &&
        request.resource.data.role == 'MEMBER' &&
        request.resource.data.status == 'ACTIVE';
      allow update: if isAuthenticated() && isGroupAdmin(groupId) &&
        request.resource.data.role == resource.data.role; // Cannot change roles
      allow delete: if isAuthenticated() && isGroupAdmin(groupId) && uid != getGroupData(groupId).adminUid;
    }

    // Invitations
    match /groups/{groupId}/invitations/{invitationId} {
      allow read: if isAuthenticated() && 
        (isGroupAdmin(groupId) || request.auth.token.email == resource.data.email);
      allow create: if isAuthenticated() && isGroupAdmin(groupId) &&
        request.resource.data.invitedBy == request.auth.uid &&
        request.resource.data.role == 'MEMBER' &&
        request.resource.data.status == 'PENDING';
      allow update: if isAuthenticated() && 
        (isGroupAdmin(groupId) || request.auth.token.email == resource.data.email) &&
        request.resource.data.status in ['ACCEPTED', 'EXPIRED', 'REVOKED'];
      allow delete: if false;
    }

    // Photos
    match /groups/{groupId}/photos/{photoId} {
      allow read: if isAuthenticated() && isGroupMember(groupId);
      allow create: if isAuthenticated() && isGroupMember(groupId) &&
        request.resource.data.uploaderUid == request.auth.uid &&
        request.resource.data.processingStatus == 'PENDING';
      allow update: if isAuthenticated() && isGroupMember(groupId) &&
        (request.auth.uid == resource.data.uploaderUid || isGroupAdmin(groupId));
      allow delete: if isAuthenticated() && isGroupAdmin(groupId);
    }

    // Albums
    match /groups/{groupId}/albums/{albumId} {
      allow read: if isAuthenticated() && isGroupMember(groupId);
      allow create: if isAuthenticated() && isGroupMember(groupId) &&
        request.resource.data.createdBy == request.auth.uid;
      allow update: if isAuthenticated() && isGroupMember(groupId) &&
        (request.auth.uid == resource.data.createdBy || isGroupAdmin(groupId));
      allow delete: if isAuthenticated() && isGroupAdmin(groupId);
    }

    // Photo References (album membership)
    match /groups/{groupId}/albums/{albumId}/photoRefs/{photoId} {
      allow read: if isAuthenticated() && isGroupMember(groupId);
      allow create: if isAuthenticated() && isGroupMember(groupId);
      allow delete: if isAuthenticated() && 
        (isGroupAdmin(groupId) || request.auth.uid == resource.data.addedBy);
    }
  }
}
```

---

## 3. Cloudflare R2 Bucket Architecture

### Bucket Configuration

```
Bucket Name: private-friends-photos
Region: Auto (or nearest to users)
Access: Private (no public access)
CORS: Configured for mobile app origins only
```

### Object Structure

```
private-friends-photos/
├── groups/
│   └── {groupId}/
│       ├── photos/
│       │   └── {photoId}/
│       │       ├── original.{ext}           # Original image (preserved)
│       │       ├── thumbnail.webp           # Optimized thumbnail (~400px max)
│       │       └── metadata.json            # Optional: processing metadata
│       └── temporary/
│           └── {uploadId}/                  # Multipart upload staging
│               └── part-{n}
```

### Object Key Patterns

```typescript
// Key generators
const originalKey = (groupId: string, photoId: string, ext: string) => 
  `groups/${groupId}/photos/${photoId}/original.${ext}`;

const thumbnailKey = (groupId: string, photoId: string) => 
  `groups/${groupId}/photos/${photoId}/thumbnail.webp`;

const tempUploadKey = (groupId: string, uploadId: string) => 
  `groups/${groupId}/temporary/${uploadId}`;
```

### Lifecycle Rules

```json
// R2 Lifecycle Configuration
{
  "rules": [
    {
      "id": "cleanup-temp-uploads",
      "status": "Enabled",
      "filter": { "prefix": "groups/" },
      "expiration": { "days": 1 },
      "abortIncompleteMultipartUpload": { "daysAfterInitiation": 1 }
    },
    {
      "id": "cleanup-orphaned-thumbnails",
      "status": "Enabled",
      "filter": { "prefix": "groups/" },
      "expiration": { "days": 30 }
    }
  ]
}
```

### R2 Security

- **Bucket Policy**: Deny all public access
- **CORS**: Only allow `https://*.expo.app`, `exp://*`, `http://localhost:*`
- **Presigned URLs**: 15-minute expiry for uploads, 10-minute for downloads
- **Content-Type Validation**: Enforced on upload via Worker

---

## 4. Cloudflare Workers API Design

### API Endpoints

```
Base URL: https://api.friends-photos.{workers.dev}/api/v1

Authentication: Authorization: Bearer <Firebase ID Token>
```

| Method | Endpoint | Description | Auth | Permissions |
|--------|----------|-------------|------|-------------|
| POST | `/auth/verify` | Verify Firebase token, return user profile | Required | Any member |
| POST | `/groups` | Create group (first user) | Required | - |
| GET | `/groups/{groupId}` | Get group info | Required | Member |
| POST | `/groups/{groupId}/invitations` | Create invitation | Required | Admin |
| GET | `/groups/{groupId}/invitations` | List invitations | Required | Admin |
| DELETE | `/groups/{groupId}/invitations/{id}` | Revoke invitation | Required | Admin |
| POST | `/invitations/{token}/accept` | Accept invitation | Required | Invited user |
| GET | `/groups/{groupId}/members` | List members | Required | Member |
| DELETE | `/groups/{groupId}/members/{uid}` | Remove member | Required | Admin |
| POST | `/groups/{groupId}/photos/upload-url` | Get presigned upload URL | Required | Member |
| POST | `/groups/{groupId}/photos/complete` | Complete upload, trigger processing | Required | Member |
| GET | `/groups/{groupId}/photos` | List photos (paginated) | Required | Member |
| GET | `/groups/{groupId}/photos/{photoId}` | Get photo metadata | Required | Member |
| POST | `/groups/{groupId}/photos/{photoId}/download-url` | Get presigned download URL | Required | Member |
| DELETE | `/groups/{groupId}/photos/{photoId}` | Delete photo | Required | Admin |
| POST | `/groups/{groupId}/albums` | Create album | Required | Member |
| GET | `/groups/{groupId}/albums` | List albums | Required | Member |
| GET | `/groups/{groupId}/albums/{albumId}` | Get album details | Required | Member |
| PATCH | `/groups/{groupId}/albums/{albumId}` | Update album | Required | Creator/Admin |
| DELETE | `/groups/{groupId}/albums/{albumId}` | Delete album | Required | Admin |
| POST | `/groups/{groupId}/albums/{albumId}/photos` | Add photo to album | Required | Member |
| DELETE | `/groups/{groupId}/albums/{albumId}/photos/{photoId}` | Remove photo from album | Required | Member/Admin |
| GET | `/groups/{groupId}/storage-usage` | Get storage stats | Required | Admin |

### Request/Response Types

```typescript
// types/api.ts

// Auth
interface VerifyTokenResponse {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  groupId: string | null;
  role: 'ADMIN' | 'MEMBER' | null;
}

// Groups
interface CreateGroupRequest {
  groupName: string;
}

interface GroupResponse {
  groupId: string;
  groupName: string;
  adminUid: string;
  memberCount: number;
  photoCount: number;
  storageUsageBytes: number;
  createdAt: string;
}

// Invitations
interface CreateInvitationRequest {
  email: string;
}

interface InvitationResponse {
  invitationId: string;
  email: string;
  invitedBy: string;
  role: 'MEMBER';
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';
  createdAt: string;
  expiresAt: string;
}

interface AcceptInvitationRequest {
  token: string;
}

// Photos
interface GetUploadUrlRequest {
  fileName: string;
  mimeType: string;
  fileSize: number;
}

interface GetUploadUrlResponse {
  uploadUrl: string;
  photoId: string;
  objectKey: string;
  expiresAt: string;
}

interface CompleteUploadRequest {
  photoId: string;
  originalObjectKey: string;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSizeBytes: number;
}

interface PhotoResponse {
  photoId: string;
  uploaderUid: string;
  uploaderName: string;
  thumbnailUrl: string;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  createdAt: string;
  processingStatus: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
  albumRefs: string[];
}

interface ListPhotosResponse {
  photos: PhotoResponse[];
  nextCursor: string | null;
  hasMore: boolean;
}

interface GetDownloadUrlResponse {
  downloadUrl: string;
  expiresAt: string;
}

// Albums
interface CreateAlbumRequest {
  name: string;
  description?: string;
  coverPhotoId?: string;
}

interface AlbumResponse {
  albumId: string;
  name: string;
  description: string;
  coverPhotoId: string | null;
  coverThumbnailUrl: string | null;
  createdBy: string;
  creatorName: string;
  createdAt: string;
  updatedAt: string;
  photoCount: number;
}

interface AddPhotoToAlbumRequest {
  photoId: string;
}

// Storage
interface StorageUsageResponse {
  totalBytes: number;
  photoCount: number;
  originalBytes: number;
  thumbnailBytes: number;
}
```

### Worker Middleware Chain

```typescript
// workers/src/middleware/index.ts

// 1. CORS Handling
// 2. Firebase Token Verification (using Firebase Admin SDK)
// 3. Group Membership Validation
// 4. Permission Checking (role-based)
// 5. Input Validation (Zod schemas)
// 6. Rate Limiting (per user)
// 7. Request Logging
// 8. Error Handling
```

---

## 5. Authentication Workflow

### Firebase Auth Flow

```
┌─────────┐     ┌─────────────┐     ┌──────────────┐     ┌────────────┐
│  User   │────▶│  Mobile App │────▶│ Firebase Auth │────▶│  ID Token  │
│         │     │  (Expo)     │     │  (Google/    │     │  (JWT)     │
└─────────┘     └─────────────┘     │   Email)     │     └──────┬─────┘
                                    └──────────────┘            │
                                                                 │
                                    ┌──────────────┐            │
                                    │ Cloudflare   │◀───────────┘
                                    │ Workers      │   ID Token
                                    │ (Verify)     │
                                    └──────┬───────┘
                                           │
                                           ▼
                                    ┌──────────────┐
                                    │  Firestore   │
                                    │  (User Doc)  │
                                    └──────────────┘
```

### Token Verification in Workers

```typescript
// workers/src/auth/verify.ts
import { getAuth } from 'firebase-admin/auth';

export async function verifyFirebaseToken(idToken: string) {
  try {
    const decodedToken = await getAuth().verifyIdToken(idToken, true); // checkRevoked
    return {
      uid: decodedToken.uid,
      email: decodedToken.email,
      emailVerified: decodedToken.email_verified,
      name: decodedToken.name,
      picture: decodedToken.picture,
    };
  } catch (error) {
    throw new AuthenticationError('Invalid or expired token');
  }
}
```

### Session Management

- Firebase handles token refresh automatically (1-hour expiry)
- Mobile app stores tokens securely (Expo SecureStore)
- Workers validate token on every request
- Revoked tokens detected via `checkRevoked: true`

---

## 6. Group Invitation Workflow

### Invitation Flow

```
Admin                          Backend                          Invitee
  │                              │                                │
  │ POST /invitations            │                                │
  │ { email: "friend@college.edu" }                           │
  ├─────────────────────────────▶│                                │
  │                              │ Create invitation doc          │
  │                              │ Generate secure token          │
  │                              │ Set expiry (7 days)            │
  │                              │                                │
  │◀─────────────────────────────┤ Invitation created             │
  │ { invitationId, token,       │                                │
  │   expiresAt }                │                                │
  │                              │                                │
  │ Share token via secure       │                                │
  │ channel (WhatsApp, etc.)     │                                │
  │                              │                                │
  │                              │                    POST /invitations/{token}/accept
  │                              │                    { firebaseIdToken }
  │                              │◀───────────────────────────────┤
  │                              │ Verify token valid             │
  │                              │ Verify email matches           │
  │                              │ Create member doc              │
  │                              │ Update invitation status       │
  │                              │ Update group memberCount       │
  │                              │                    Accepted!   │
  │                              │───────────────────────────────▶│
```

### Invitation Security

- **Token**: 32-byte cryptographically secure random (crypto.randomBytes)
- **Expiry**: 7 days (configurable)
- **Single-use**: Status changes to ACCEPTED/EXPIRED/REVOKED
- **Email binding**: Only the invited email can accept
- **Admin only**: Only admin can create/revoke invitations
- **Limit**: Max 5 members total (enforced in Worker)

---

## 7. Photo Upload Workflow

### Direct-to-R2 Upload (Presigned URL)

```
Mobile App                    Cloudflare Workers                    Cloudflare R2
   │                              │                                    │
   │ 1. Select photos             │                                    │
   │ 2. Validate (type, size)     │                                    │
   │                              │                                    │
   │ POST /photos/upload-url      │                                    │
   │ { fileName, mimeType,        │                                    │
   │   fileSize, albumId? }       │                                    │
   ├────────────────────────────▶│                                    │
   │                              │ 3. Verify Firebase token           │
   │                              │ 4. Check group membership          │
   │                              │ 5. Validate file type/size         │
   │                              │ 6. Generate photoId (ULID)         │
   │                              │ 7. Create presigned PUT URL        │
   │                              │ 8. Create photo doc (PENDING)      │
   │                              │                                    │
   │◀────────────────────────────┤ { uploadUrl, photoId,             │
   │   objectKey, expiresAt }    │                                    │
   │                              │                                    │
   │ 9. PUT original to R2        │                                    │
   │    (direct, multipart if     │                                    │
   │     > 5MB)                   │                                    │
   ├────────────────────────────────────────────────────────────────▶│
   │                              │                                    │
   │                              │ 10. PUT succeeds (200)             │
   │                              │◀───────────────────────────────────┤
   │                              │                                    │
   │ POST /photos/complete        │                                    │
   │ { photoId, width, height,   │                                    │
   │   originalObjectKey }        │                                    │
   ├────────────────────────────▶│                                    │
   │                              │ 11. Verify object exists in R2     │
   │                              │ 12. Update photo doc               │
   │                              │     (processingStatus: PROCESSING) │
   │                              │ 13. Trigger thumbnail generation   │
   │                              │     (async via queue/cron)         │
   │                              │                                    │
   │◀────────────────────────────┤ { photoId, status: PROCESSING }   │
   │                              │                                    │
   │                              │ 14. Thumbnail generated            │
   │                              │ 15. Upload thumbnail to R2         │
   │                              │ 16. Update photo doc (READY)       │
   │                              │ 17. Firestore real-time update     │
   │                              │                                    │
   │ 18. Gallery updates via      │                                    │
   │     Firestore listener       │                                    │
```

### Upload Validation

| Check | Limit |
|-------|-------|
| File types | image/jpeg, image/png, image/webp, image/heic |
| Max file size | 50MB |
| Max photos per request | 20 |
| Image dimensions | Max 8000x8000px |

### Multipart Upload for Large Files

- Files > 5MB use multipart upload
- Worker generates multipart upload ID
- App uploads parts in parallel (3 parts max)
- Worker completes multipart upload on `/photos/complete`

---

## 8. Thumbnail Generation Workflow

### Processing Pipeline

```
┌─────────────────────────────────────────────────────────────────────┐
│                    THUMBNAIL GENERATION (Async)                      │
└─────────────────────────────────────────────────────────────────────┘

Trigger: Photo upload complete (Worker) or Retry (Cron)

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Worker     │───▶│  Queue/     │───▶│  Image      │───▶│  R2         │
│  (enqueue)  │    │  Cron       │    │  Processor  │    │  (store)    │
└─────────────┘    └─────────────┘    └──────┬──────┘    └──────┬──────┘
                                             │                  │
                                             ▼                  ▼
                                    ┌─────────────────┐ ┌─────────────────┐
                                    │  Sharp /        │ │  Update         │
                                    │  Cloudflare     │ │  Firestore      │
                                    │  Images         │ │  (READY)        │
                                    └─────────────────┘ └─────────────────┘
```

### Implementation Options

**Option A: Cloudflare Workers + Sharp (Recommended for V1)**
- Use `sharp` WASM in Worker (limited to 10ms CPU)
- Process synchronously in `/photos/complete` for small images
- For large images: return early, process via Cron Trigger

**Option B: Cloudflare Images (Paid)**
- Automatic variants, CDN delivery
- Cost: $5/month + $1/100k images
- Simpler but adds cost

**Option C: Separate Processing Worker (Queue)**
- HTTP-triggered Worker for processing
- Better for heavy processing
- More complex infrastructure

### Thumbnail Specifications

```typescript
const THUMBNAIL_CONFIG = {
  maxDimension: 400,           // Max width OR height
  format: 'webp',              // Modern, efficient
  quality: 75,                 // Good quality/size balance
  fit: 'inside',               // Maintain aspect ratio
  withoutEnlargement: true,    // Don't upscale small images
};

// Target: 30-100 KB per thumbnail
```

### Failure Handling

- **Max retries**: 3 (exponential backoff)
- **Dead letter**: Move to `processingStatus: 'FAILED'` after retries
- **Admin retry**: Manual retry button in admin panel
- **Monitoring**: Log failures to Workers Logs

---

## 9. Secure Download Workflow

### Presigned Download URL Flow

```
Mobile App                    Cloudflare Workers                    Cloudflare R2
   │                              │                                    │
   │ User taps "Download"         │                                    │
   │                              │                                    │
   │ POST /photos/{id}/download-url                              │
   │ { firebaseIdToken }          │                                    │
   ├────────────────────────────▶│                                    │
   │                              │ 1. Verify token                    │
   │                              │ 2. Check group membership          │
   │                              │ 3. Verify photo exists & READY     │
   │                              │ 4. Generate presigned GET URL      │
   │                              │    (10 min expiry)                 │
   │                              │                                    │
   │◀────────────────────────────┤ { downloadUrl, expiresAt }        │
   │                              │                                    │
   │ 5. GET downloadUrl           │                                    │
   ├────────────────────────────────────────────────────────────────▶│
   │                              │                                    │
   │ 6. Stream original image     │                                    │
   │◀────────────────────────────────────────────────────────────────┤
   │                              │                                    │
   │ 7. Save to device gallery    │                                    │
   │    (user explicit action)    │                                    │
```

### Security Controls

- **Short expiry**: 10 minutes (vs 15 min for upload)
- **One-time use**: Optional - track download count in Firestore
- **No bulk download**: Single photo only in V1
- **Audit log**: Record download in Firestore (optional)

---

## 10. Photo Deletion Workflow

### Admin-Only Deletion

```
Admin                          Cloudflare Workers                    Cloudflare R2
  │                              │                                    │
  │ Tap "Delete" on photo        │                                    │
  │ Show confirmation dialog     │                                    │
  │ "This will remove for       │                                    │
  │  all 5 members. Continue?"   │                                    │
  │                              │                                    │
  │ Confirm                      │                                    │
  │                              │                                    │
  │ DELETE /photos/{photoId}     │                                    │
  │ { firebaseIdToken }          │                                    │
  ├────────────────────────────▶│                                    │
   │                              │ 1. Verify token                    │
   │                              │ 2. Check ADMIN role                │
   │                              │ 3. Get photo metadata              │
   │                              │ 4. Delete original from R2         │
   │                              │ 5. Delete thumbnail from R2        │
   │                              │ 6. Delete photo doc from Firestore │
   │                              │ 7. Remove from album photoRefs     │
   │                              │ 8. Decrement album photoCount      │
   │                              │ 9. Decrement group photoCount      │
   │                              │ 10. Decrement storageUsageBytes    │
   │                              │                                    │
   │◀────────────────────────────┤ { success: true }                 │
   │                              │                                    │
   │ Gallery updates via          │                                    │
   │ Firestore listener           │                                    │
```

### Partial Failure Handling

```typescript
async function deletePhoto(photoId: string, groupId: string) {
  const photo = await getPhoto(photoId);
  const errors: string[] = [];
  
  // Delete from R2 (best effort, continue on failure)
  try {
    await r2.delete(photo.originalObjectKey);
  } catch (e) { errors.push(`Original: ${e.message}`); }
  
  try {
    await r2.delete(photo.thumbnailObjectKey);
  } catch (e) { errors.push(`Thumbnail: ${e.message}`); }
  
  // Delete from Firestore (transaction for consistency)
  await runTransaction(async (tx) => {
    tx.delete(photoRef);
    // Update album photoRefs
    for (const albumId of photo.albumRefs) {
      tx.delete(albumPhotoRef(albumId, photoId));
      tx.update(albumRef(albumId), { photoCount: increment(-1), updatedAt: now() });
    }
    // Update group counters
    tx.update(groupRef(groupId), { 
      photoCount: increment(-1),
      storageUsageBytes: increment(-photo.fileSizeBytes)
    });
  });
  
  // If R2 deletions failed, schedule cleanup job
  if (errors.length > 0) {
    await scheduleCleanupJob({ photoId, errors });
  }
}
```

---

## 11. Security Model

### Defense in Depth

```
┌─────────────────────────────────────────────────────────────────┐
│                      SECURITY LAYERS                             │
├─────────────────────────────────────────────────────────────────┤
│  1. NETWORK                                                     │
│     - HTTPS everywhere (TLS 1.3)                                │
│     - CORS restricted to app origins                            │
│     - No public R2 access                                       │
├─────────────────────────────────────────────────────────────────┤
│  2. AUTHENTICATION                                              │
│     - Firebase Auth (Google/Email)                              │
│     - ID Token verification on every Workers request            │
│     - Token revocation checking                                 │
│     - Secure token storage (Expo SecureStore)                   │
├─────────────────────────────────────────────────────────────────┤
│  3. AUTHORIZATION                                               │
│     - Group membership verified in Workers                      │
│     - Role-based permissions (ADMIN/MEMBER)                     │
│     - Firestore Security Rules (backend enforcement)            │
│     - Never trust client-provided UID/role                      │
├─────────────────────────────────────────────────────────────────┤
│  4. DATA PROTECTION                                             │
│     - Private R2 bucket                                         │
│     - Presigned URLs (short-lived, scoped)                      │
│     - No credentials in mobile app                              │
│     - Input validation (Zod schemas)                            │
│     - Path traversal prevention                                 │
├─────────────────────────────────────────────────────────────────┤
│  5. OPERATIONAL                                                 │
│     - Rate limiting (per user, per endpoint)                    │
│     - Request logging & monitoring                              │
│     - Error handling without info leakage                       │
│     - Audit logging for admin actions                           │
└─────────────────────────────────────────────────────────────────┘
```

### Key Security Principles

1. **Zero Trust**: Every request verified independently
2. **Least Privilege**: Members can only access their group's data
3. **Backend Enforcement**: Firestore Rules + Workers validation
4. **No Secrets in Client**: R2 keys, Firebase Admin SDK only in Workers
5. **Short-Lived Credentials**: Presigned URLs expire in minutes
6. **Audit Trail**: Admin actions logged

---

## 12. Cost Estimation

### Monthly Costs (5 Users, ~1000 Photos/Month)

| Service | Free Tier | Estimated Usage | Estimated Cost |
|---------|-----------|-----------------|----------------|
| **Firebase Auth** | 50k MAU | 5 users | **$0** |
| **Firestore** | 50k reads/day, 20k writes/day | ~15k reads, ~5k writes/day | **$0** |
| **Firebase Storage** | N/A (using R2) | N/A | **$0** |
| **Cloudflare R2** | 10 GB storage, 1M Class A, 10M Class B | ~5 GB, ~500k Class A, ~5M Class B | **$0** |
| **Cloudflare Workers** | 100k requests/day | ~50k requests/day | **$0** |
| **Cloudflare Images** | Not using (using Sharp) | N/A | **$0** |
| **Total Monthly** | | | **$0** |

### Annual Projection (Growth)

| Scenario | Photos | Storage | Monthly Cost |
|----------|--------|---------|--------------|
| Current (5 users) | 1,000 | 5 GB | $0 |
| 1 Year (5 users) | 12,000 | 15 GB | ~$0.15 (R2 overage) |
| 5 Years (5 users) | 60,000 | 50 GB | ~$1.50 (R2 overage) |

### Cost Optimization Strategies

1. **R2 Free Tier**: 10 GB storage + 1M Class A + 10M Class B ops/month
2. **Thumbnail Size**: Keep ~50KB average (400px WebP)
3. **Compression**: Original images kept as-is (user requirement)
4. **Cleanup**: Auto-delete temp files, orphaned thumbnails
5. **Monitoring**: Alert at 80% free tier usage

---

## 13. Complete Folder Structure

```
firstApp/
├── .github/
│   └── workflows/
│       ├── mobile-ci.yml
│       └── workers-ci.yml
│
├── .vscode/
│   ├── settings.json
│   └── extensions.json
│
├── app/                          # Expo Router (mobile app)
│   ├── _layout.tsx               # Root layout
│   ├── +not-found.tsx
│   │
│   ├── (auth)/                   # Auth stack (no tabs)
│   │   ├── _layout.tsx
│   │   ├── welcome.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   ├── google-login.tsx
│   │   └── forgot-password.tsx
│   │
│   ├── (tabs)/                   # Main app tabs
│   │   ├── _layout.tsx           # Tab navigator
│   │   ├── index.tsx             # Memories (Gallery)
│   │   ├── albums.tsx            # Albums list
│   │   ├── upload.tsx            # Upload screen
│   │   └── settings.tsx          # Settings
│   │
│   ├── albums/
│   │   ├── [albumId].tsx         # Album detail
│   │   ├── create.tsx            # Create album
│   │   └── edit.tsx              # Edit album
│   │
│   ├── photos/
│   │   ├── [photoId].tsx         # Photo viewer
│   │   └── upload.tsx            # Multi-photo upload
│   │
│   ├── settings/
│   │   ├── index.tsx             # Settings main
│   │   ├── members.tsx           # Group members
│   │   ├── admin.tsx             # Admin controls
│   │   ├── invitations.tsx       # Manage invitations
│   │   └── storage.tsx           # Storage usage
│   │
│   └── modal/                    # Modal screens
│       └── photo-viewer.tsx      # Full-screen photo viewer
│
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── LoadingSkeleton.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ErrorBanner.tsx
│   │   │   └── ConfirmDialog.tsx
│   │   │
│   │   ├── gallery/
│   │   │   ├── PhotoGrid.tsx
│   │   │   ├── PhotoGridItem.tsx
│   │   │   ├── GalleryHeader.tsx
│   │   │   └── SortSelector.tsx
│   │   │
│   │   ├── albums/
│   │   │   ├── AlbumCard.tsx
│   │   │   ├── AlbumGrid.tsx
│   │   │   ├── AlbumCover.tsx
│   │   │   └── AlbumPhotoGrid.tsx
│   │   │
│   │   ├── upload/
│   │   │   ├── ImagePicker.tsx
│   │   │   ├── UploadProgress.tsx
│   │   │   ├── UploadQueue.tsx
│   │   │   └── PhotoPreview.tsx
│   │   │
│   │   └── photo-viewer/
│   │       ├── PhotoViewer.tsx
│   │       ├── ZoomableImage.tsx
│   │       ├── PhotoMetadata.tsx
│   │       └── SwipeNavigator.tsx
│   │
│   ├── features/
│   │   ├── authentication/
│   │   │   ├── authService.ts
│   │   │   ├── useAuth.ts
│   │   │   └── authStorage.ts
│   │   │
│   │   ├── groups/
│   │   │   ├── groupService.ts
│   │   │   ├── useGroup.ts
│   │   │   └── invitationService.ts
│   │   │
│   │   ├── photos/
│   │   │   ├── photoService.ts
│   │   │   ├── usePhotos.ts
│   │   │   ├── usePhotoUpload.ts
│   │   │   └── usePhotoDownload.ts
│   │   │
│   │   ├── albums/
│   │   │   ├── albumService.ts
│   │   │   ├── useAlbums.ts
│   │   │   └── useAlbumPhotos.ts
│   │   │
│   │   └── members/
│   │       ├── memberService.ts
│   │       └── useMembers.ts
│   │
│   ├── services/
│   │   ├── firebase/
│   │   │   ├── config.ts
│   │   │   ├── auth.ts
│   │   │   ├── firestore.ts
│   │   │   └── listeners.ts
│   │   │
│   │   ├── cloudflare/
│   │   │   ├── apiClient.ts
│   │   │   ├── endpoints.ts
│   │   │   └── types.ts
│   │   │
│   │   └── storage/
│   │       ├── imageCache.ts
│   │       └── downloadManager.ts
│   │
│   ├── hooks/
│   │   ├── useInfiniteScroll.ts
│   │   ├── usePullToRefresh.ts
│   │   ├── useImageCache.ts
│   │   ├── usePermissions.ts
│   │   └── useNetworkStatus.ts
│   │
│   ├── contexts/
│   │   ├── AuthContext.tsx
│   │   ├── GroupContext.tsx
│   │   └── ThemeContext.tsx
│   │
│   ├── types/
│   │   ├── api.ts
│   │   ├── models.ts
│   │   ├── navigation.ts
│   │   └── global.d.ts
│   │
│   ├── constants/
│   │   ├── config.ts
│   │   ├── colors.ts
│   │   ├── spacing.ts
│   │   ├── typography.ts
│   │   └── limits.ts
│   │
│   ├── utils/
│   │   ├── date.ts
│   │   ├── file.ts
│   │   ├── image.ts
│   │   ├── validation.ts
│   │   └── helpers.ts
│   │
│   ├── theme/
│   │   ├── light.ts
│   │   ├── dark.ts
│   │   └── index.ts
│   │
│   └── validation/
│       ├── schemas.ts
│       └── validators.ts
│
├── workers/                      # Cloudflare Workers
│   ├── package.json
│   ├── tsconfig.json
│   ├── wrangler.toml
│   ├── src/
│   │   ├── index.ts              # Entry point
│   │   ├── config.ts
│   │   │
│   │   ├── auth/
│   │   │   ├── verify.ts
│   │   │   ├── firebase-admin.ts
│   │   │   └── middleware.ts
│   │   │
│   │   ├── middleware/
│   │   │   ├── cors.ts
│   │   │   ├── rateLimit.ts
│   │   │   ├── validation.ts
│   │   │   └── errorHandler.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── groups.ts
│   │   │   ├── invitations.ts
│   │   │   ├── photos.ts
│   │   │   ├── albums.ts
│   │   │   ├── members.ts
│   │   │   └── storage.ts
│   │   │
│   │   ├── r2/
│   │   │   ├── client.ts
│   │   │   ├── presigned.ts
│   │   │   ├── keys.ts
│   │   │   └── cleanup.ts
│   │   │
│   │   ├── image-processing/
│   │   │   ├── thumbnail.ts
│   │   │   ├── processor.ts
│   │   │   └── queue.ts
│   │   │
│   │   ├── permissions/
│   │   │   ├── roles.ts
│   │   │   ├── guards.ts
│   │   │   └── membership.ts
│   │   │
│   │   └── utils/
│   │       ├── crypto.ts
│   │       ├── dates.ts
│   │       └── responses.ts
│   │
│   └── test/
│       ├── auth.test.ts
│       ├── photos.test.ts
│       └── permissions.test.ts
│
├── firebase/
│   ├── firestore.rules
│   ├── firestore.indexes.json
│   ├── firebase.json
│   └── .firebaserc
│
├── tests/                        # Mobile app tests
│   ├── __mocks__/
│   ├── components/
│   ├── features/
│   ├── hooks/
│   └── utils/
│
├── assets/
│   ├── images/
│   ├── fonts/
│   └── icons/
│
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── deployment.md
│   └── testing.md
│
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── app.json
├── eas.json
├── README.md
└── DESIGN.md                   # This file
```

---

## 14. Milestone-Based Implementation Roadmap

### Phase 1: Project Foundation (Week 1)
**Goal**: Running Expo app with TypeScript, basic navigation, Firebase config

- [ ] Initialize Expo project with TypeScript template
- [ ] Configure Expo Router with (auth) and (tabs) layouts
- [ ] Set up Firebase project (Auth, Firestore)
- [ ] Configure Cloudflare account (R2, Workers)
- [ ] Create design system (colors, spacing, typography, theme)
- [ ] Set up ESLint, Prettier, Husky
- [ ] Configure CI/CD (GitHub Actions)
- [ ] **Test**: App launches, navigation works

### Phase 2: Authentication (Week 2)
**Goal**: Full auth flow with Google + Email

- [ ] Firebase Auth configuration
- [ ] Google Sign-In (Expo AuthSession)
- [ ] Email/Password registration & login
- [ ] Password reset flow
- [ ] Email verification
- [ ] Session persistence (SecureStore)
- [ ] AuthContext + useAuth hook
- [ ] Protected routes (redirect unauthenticated)
- [ ] **Test**: Register, login, logout, password reset, session restore

### Phase 3: Group Management (Week 3)
**Goal**: Group creation, invitations, membership

- [ ] Group creation on first login
- [ ] Admin assignment
- [ ] Invitation system (create, list, revoke)
- [ ] Invitation acceptance flow
- [ ] Member listing
- [ ] Member removal (admin only)
- [ ] Group context + useGroup hook
- [ ] Firestore security rules for groups/members/invitations
- [ ] **Test**: Create group, invite 4 friends, accept invites, remove member

### Phase 4: Cloudflare R2 Integration (Week 4)
**Goal**: Secure image upload/download via Workers

- [ ] Create private R2 bucket
- [ ] Configure Workers project (wrangler.toml)
- [ ] Firebase Admin SDK in Workers
- [ ] Token verification middleware
- [ ] Group membership validation middleware
- [ ] Presigned PUT URL generation
- [ ] Direct-to-R2 upload from mobile
- [ ] Presigned GET URL for downloads
- [ ] CORS configuration
- [ ] **Test**: Upload photo → appears in R2 → download works

### Phase 5: Image Processing (Week 5)
**Goal**: Automatic thumbnail generation

- [ ] Sharp integration in Workers
- [ ] Thumbnail generation (400px WebP)
- [ ] Async processing (Cron Trigger or Queue)
- [ ] Processing status tracking (PENDING→PROCESSING→READY/FAILED)
- [ ] Retry mechanism (3x with backoff)
- [ ] Failure handling & admin retry
- [ ] **Test**: Upload → thumbnail appears → gallery shows thumbnail

### Phase 6: Shared Gallery (Week 6)
**Goal**: Beautiful, performant photo gallery

- [ ] Three-column grid (FlashList for performance)
- [ ] Thumbnail loading (Expo Image)
- [ ] Newest/Oldest sorting
- [ ] Pagination (cursor-based)
- [ ] Pull-to-refresh
- [ ] Loading skeletons
- [ ] Empty states
- [ ] Error handling + retry
- [ ] Firestore real-time listeners
- [ ] **Test**: Gallery loads, scrolls smoothly, real-time updates

### Phase 7: Photo Viewer (Week 6-7)
**Goal**: Full-screen viewing with zoom/swipe

- [ ] Modal full-screen viewer
- [ ] Pinch-to-zoom (Reanimated)
- [ ] Swipe navigation (Reanimated)
- [ ] Photo metadata display
- [ ] Download button (presigned URL)
- [ ] Save to device gallery
- [ ] **Test**: View, zoom, swipe, download

### Phase 8: Albums (Week 7-8)
**Goal**: Album creation and management

- [ ] Create album (name, description, cover)
- [ ] Album list grid
- [ ] Album detail view
- [ ] Add photos to album (multi-select)
- [ ] Remove photos from album
- [ ] Change album cover
- [ ] Album deletion (admin only)
- [ ] Photo can belong to multiple albums
- [ ] **Test**: Create albums, add/remove photos, delete album (admin)

### Phase 9: Permissions & Security (Week 8)
**Goal**: Harden all permission checks

- [ ] Admin delete photo (backend enforced)
- [ ] Member cannot delete (403)
- [ ] Admin invite/remove members
- [ ] Member cannot invite (403)
- [ ] Firestore rules tested
- [ ] Workers permission guards tested
- [ ] R2 path validation
- [ ] Security audit
- [ ] **Test**: All permission scenarios

### Phase 10: Optimization & Polish (Week 9)
**Goal**: Production-ready performance

- [ ] Image caching strategy (Expo Image + custom)
- [ ] Cache clearing (settings)
- [ ] Storage usage display (admin)
- [ ] Offline handling (queue uploads)
- [ ] Network error recovery
- [ ] Performance profiling
- [ ] Memory optimization
- [ ] Accessibility audit
- [ ] **Test**: Low memory, slow network, offline

### Phase 11: Testing & Deployment (Week 10)
**Goal**: Ship to devices

- [ ] Unit tests (Jest + RNTL)
- [ ] Integration tests (Firebase Emulator)
- [ ] Workers tests
- [ ] E2E tests (Detox - optional)
- [ ] Android build (EAS Build)
- [ ] iOS build (EAS Build)
- [ ] TestFlight / Play Console internal
- [ ] Production Firebase/Workers config
- [ ] Final security review
- [ ] **Deliver**: Installable apps for 5 friends

---

## Architecture Trade-offs Summary

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| **Expo Router** vs React Navigation | Less flexible, but file-based routing | Simpler for small team, built-in deep linking |
| **Firebase Auth** vs Custom | Vendor lock-in, but battle-tested | Free, secure, handles Google/Email/Reset |
| **Firestore** vs SQL | NoSQL limitations, but real-time | Perfect for gallery sync, small dataset |
| **Cloudflare R2** vs S3 | Less tooling, but zero egress | Cost-critical for photo app |
| **Workers + Sharp** vs Cloudflare Images | More code, but free | Cost optimization for 5 users |
| **Presigned URLs** vs Proxy | Short-lived but complex | Security best practice, no bandwidth costs |
| **ULID** vs UUID | Slightly larger, but sortable | Better for pagination/cursors |
| **Reanimated** vs Gesture Handler | Steeper learning curve | 60fps animations, native driver |

---

## Next Steps

**Awaiting your approval on:**

1. ✅ System architecture (Hybrid Firebase + Cloudflare)
2. ✅ Database design (Firestore collections + security rules)
3. ✅ R2 bucket structure (Private, presigned URLs)
4. ✅ Workers API design (REST endpoints + middleware)
5. ✅ Auth workflow (Firebase ID tokens)
6. ✅ Invitation workflow (Token-based, email-bound)
7. ✅ Upload workflow (Direct-to-R2 via presigned PUT)
8. ✅ Thumbnail workflow (Async Sharp processing)
9. ✅ Download workflow (Presigned GET, 10-min expiry)
10. ✅ Deletion workflow (Admin-only, transactional)
11. ✅ Security model (Defense in depth)
12. ✅ Cost estimation (~$0/month for 5 users)
13. ✅ Folder structure (Monorepo: app/ + workers/)
14. ✅ 11-phase roadmap (~10 weeks)

**Please review and approve to begin Phase 1 implementation.**