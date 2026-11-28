# Private Cloud Photo Sharing Application - System Architecture

## Executive Summary

This document describes the complete system architecture for a private photo-sharing mobile application for exactly five college friends. The application uses a **hybrid Firebase + Cloudflare architecture** where Firebase handles authentication and metadata, while Cloudflare Workers + R2 handle secure image storage and processing.

---

## 1. Complete System Architecture

### 1.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           MOBILE APPLICATION (React Native / Expo)          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │
│  │   Auth      │  │  Gallery    │  │  Albums     │  │   Upload        │   │
│  │   Screens   │  │  Screen     │  │  Screens    │  │   Screen        │   │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └────────┬────────┘   │
│         │                │                │                 │             │
│         ▼                ▼                ▼                 ▼             │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    SERVICE LAYER (React Hooks)                       │  │
│  │  useAuth  │  usePhotos  │  useAlbums  │  useUpload  │  useMembers   │  │
│  └───────────┴────────────┴─────────────┴─────────────┴───────────────┘  │
│         │                │                │                 │             │
│         ▼                ▼                ▼                 ▼             │
│  ┌──────────────────────┐  ┌──────────────────────────────────────────┐  │
│  │  Firebase SDK        │  │  Cloudflare API Client                   │  │
│  │  - Auth              │  │  - Auth verification                     │  │
│  │  - Firestore         │  │  - Presigned URLs                        │  │
│  └──────────┬───────────┘  │  - Group/Album/Photo operations          │  │
│             │              └────────────────────┬─────────────────────┘  │
└─────────────┼───────────────────────────────────┼────────────────────────┘
              │                                   │
              ▼                                   ▼
┌─────────────────────────────┐       ┌──────────────────────────────────────┐
│      FIREBASE               │       │        CLOUDFLARE                    │
│  ┌───────────────────────┐  │       │  ┌─────────────┐  ┌─────────────┐   │
│  │  Authentication       │  │       │  │  Workers    │  │  R2 Storage │   │
│  │  - Email/Password     │  │◄──────┤  │  - API      │  │  - Originals│   │
│  │  - Google OAuth       │  │       │  │  - Auth     │  │  - Thumbs   │   │
│  │  - ID Tokens          │──┼──────►│  │  - R2 Ops   │  │  - Temp     │   │
│  └───────────────────────┘  │       │  │  - Img Proc │  └─────────────┘   │
│  ┌───────────────────────┐  │       │  └─────────────┘                    │
│  │  Cloud Firestore      │  │       └──────────────────────────────────────┘
│  │  - Users              │  │
│  │  - Groups             │  │
│  │  - Members            │  │
│  │  - Photos             │  │
│  │  - Albums             │  │
│  │  - Invitations        │  │
│  └───────────────────────┘  │
└─────────────────────────────┘
```

### 1.2 Component Responsibilities

| Component | Responsibilities |
|-----------|-----------------|
| **Mobile App** | UI, local state, image display, user interactions, token management |
| **Firebase Auth** | User registration, login, Google OAuth, session management, ID tokens |
| **Cloud Firestore** | User profiles, group metadata, memberships, invitations, photo metadata, album metadata |
| **Cloudflare Workers** | API gateway, token verification, permission checks, presigned URL generation, R2 operations, image processing coordination |
| **Cloudflare R2** | Private storage for original images, thumbnails, temporary uploads |
| **Image Processing** | Asynchronous thumbnail generation (via Workers or external service) |

### 1.3 Data Flow Patterns

#### Authentication Flow
```
User → Firebase Auth → ID Token → Mobile App → Cloudflare Workers (verify) → Allow/Deny
```

#### Photo Upload Flow
```
User selects photo → App requests upload URL → Workers verifies token + membership → 
Workers generates presigned PUT URL → App uploads directly to R2 → 
App notifies Workers upload complete → Workers validates object → 
Workers triggers thumbnail generation → Thumbnail stored in R2 → 
Photo metadata saved to Firestore → Gallery updated
```

#### Photo View/Download Flow
```
User opens photo → App requests download URL → Workers verifies token + membership → 
Workers generates presigned GET URL → App downloads original → User saves to device
```

---

## 2. Firebase Database Design

### 2.1 Collection Structure

```
firestore/
├── users/{uid}
│   ├── uid: string
│   ├── displayName: string
│   ├── email: string
│   ├── photoURL: string
│   ├── createdAt: Timestamp
│   ├── lastLoginAt: Timestamp
│   └── groupId: string (nullable)
│
├── groups/{groupId}
│   ├── groupId: string
│   ├── groupName: string
│   ├── adminUid: string
│   ├── memberCount: number
│   ├── photoCount: number
│   ├── storageUsageBytes: number
│   ├── createdAt: Timestamp
│   └── settings: object
│
├── groups/{groupId}/members/{uid}
│   ├── uid: string
│   ├── role: 'ADMIN' | 'MEMBER'
│   ├── joinedAt: Timestamp
│   ├── status: 'ACTIVE' | 'PENDING' | 'REMOVED'
│   └── invitedBy: string
│
├── groups/{groupId}/invitations/{invitationId}
│   ├── invitationId: string
│   ├── email: string
│   ├── token: string (hashed)
│   ├── invitedBy: string
│   ├── role: 'MEMBER'
│   ├── createdAt: Timestamp
│   ├── expiresAt: Timestamp
│   ├── status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED'
│   └── acceptedAt: Timestamp (nullable)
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
│   ├── albumRefs: string[] (album IDs this photo belongs to)
│   └── deletedAt: Timestamp (nullable)
│
├── groups/{groupId}/albums/{albumId}
│   ├── albumId: string
│   ├── name: string
│   ├── description: string
│   ├── coverPhotoId: string (nullable)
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

### 2.2 Composite Indexes Required

```json
{
  "indexes": [
    {
      "collectionGroup": "photos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "groupId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "photos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "groupId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "photos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "groupId", "order": "ASCENDING" },
        { "fieldPath": "processingStatus", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "albums",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "groupId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "photoRefs",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "albumId", "order": "ASCENDING" },
        { "fieldPath": "addedAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

### 2.3 Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function getUserData(uid) {
      return get(/databases/$(database)/documents/users/$(uid)).data;
    }
    
    function getGroupData(groupId) {
      return get(/databases/$(database)/documents/groups/$(groupId)).data;
    }
    
    function getMembership(groupId, uid) {
      return get(/databases/$(database)/documents/groups/$(groupId)/members/$(uid)).data;
    }
    
    function isMember(groupId) {
      return isAuthenticated() && 
             getMembership(groupId, request.auth.uid) != null &&
             getMembership(groupId, request.auth.uid).status == 'ACTIVE';
    }
    
    function isAdmin(groupId) {
      return isMember(groupId) && 
             getMembership(groupId, request.auth.uid).role == 'ADMIN';
    }
    
    function getUserGroupId() {
      return getUserData(request.auth.uid).groupId;
    }

    // Users - users can read their own data, create their profile
    match /users/{uid} {
      allow create: if isAuthenticated() && request.auth.uid == uid;
      allow read, update: if isAuthenticated() && request.auth.uid == uid;
      allow delete: if false; // Admin only via backend
    }

    // Groups - only members can read, only admin can create/update
    match /groups/{groupId} {
      allow read: if isMember(groupId);
      allow create: if isAuthenticated() && 
                        request.resource.data.adminUid == request.auth.uid &&
                        request.resource.data.memberCount == 1;
      allow update: if isAdmin(groupId);
      allow delete: if false; // Not supported in V1
    }

    // Members - members can read, admin can create/update/delete
    match /groups/{groupId}/members/{uid} {
      allow read: if isMember(groupId);
      allow create: if isAdmin(groupId) && 
                       request.resource.data.role == 'MEMBER' &&
                       getGroupData(groupId).memberCount < 5;
      allow update: if isAdmin(groupId) && 
                       request.resource.data.keys().hasOnly(['role', 'status']) &&
                       request.resource.data.role in ['ADMIN', 'MEMBER'];
      allow delete: if isAdmin(groupId) && uid != getGroupData(groupId).adminUid;
    }

    // Invitations - admin can create/read/revoke, invited user can accept
    match /groups/{groupId}/invitations/{invitationId} {
      allow read: if isAdmin(groupId);
      allow create: if isAdmin(groupId) &&
                       request.resource.data.invitedBy == request.auth.uid &&
                       request.resource.data.role == 'MEMBER';
      allow update: if isAuthenticated() && 
                       (isAdmin(groupId) || 
                        (request.auth.token.email == resource.data.email && 
                         resource.data.status == 'PENDING'));
      allow delete: if isAdmin(groupId);
    }

    // Photos - members can read/create, admin can delete
    match /groups/{groupId}/photos/{photoId} {
      allow read: if isMember(groupId) && resource.data.deletedAt == null;
      allow create: if isMember(groupId) &&
                       request.resource.data.uploaderUid == request.auth.uid &&
                       request.resource.data.processingStatus == 'PENDING';
      allow update: if isMember(groupId) && 
                       (request.auth.uid == resource.data.uploaderUid || isAdmin(groupId)) &&
                       request.resource.data.diff(resource.data).affectedKeys()
                         .hasOnly(['processingStatus', 'thumbnailObjectKey', 'albumRefs', 'width', 'height', 'fileSizeBytes']);
      allow delete: if isAdmin(groupId);
    }

    // Albums - members can read/create/update own, admin can delete any
    match /groups/{groupId}/albums/{albumId} {
      allow read: if isMember(groupId);
      allow create: if isMember(groupId) && 
                       request.resource.data.createdBy == request.auth.uid;
      allow update: if isMember(groupId) && 
                       (request.auth.uid == resource.data.createdBy || isAdmin(groupId));
      allow delete: if isAdmin(groupId);
    }

    // Album photo references - members can add to albums they can access
    match /groups/{groupId}/albums/{albumId}/photoRefs/{photoId} {
      allow read: if isMember(groupId);
      allow create: if isMember(groupId) &&
                       request.resource.data.addedBy == request.auth.uid &&
                       exists(/databases/$(database)/documents/groups/$(groupId)/photos/$(photoId)) &&
                       exists(/databases/$(database)/documents/groups/$(groupId)/albums/$(albumId));
      allow delete: if isMember(groupId) &&
                       (request.auth.uid == resource.data.addedBy || isAdmin(groupId));
    }
  }
}
```

---

## 3. Cloudflare R2 Bucket Architecture

### 3.1 Bucket Configuration

| Setting | Value |
|---------|-------|
| Bucket Name | `private-friends-photos` |
| Access | Private (no public access) |
| CORS | Configured for mobile app origins only |
| Versioning | Disabled (cost optimization) |
| Lifecycle Rules | Clean up `temporary/` objects older than 24 hours |

### 3.2 Object Key Structure

```
groups/
└── {groupId}/
    ├── photos/
    │   └── {photoId}/
    │       ├── original.{ext}          # Original uploaded file
    │       ├── thumbnail.webp          # Optimized thumbnail (~400px max)
    │       └── metadata.json           # Optional: dimensions, processing info
    │
    └── temporary/
        └── {uploadId}/                 # Temporary uploads (cleanup after 24h)
            └── {originalFileName}
```

### 3.3 Storage Estimates (5 users, 1000 photos each)

| Item | Count | Avg Size | Total |
|------|-------|----------|-------|
| Originals | 5,000 | 5 MB | 25 GB |
| Thumbnails | 5,000 | 50 KB | 250 MB |
| **Total** | | | **~25.25 GB** |

**Monthly R2 Cost Estimate**: ~$0.38 (Class A operations) + $0.38 (Class B) + $0.38 (storage) = **~$1.14/month**

---

## 4. Cloudflare Workers API Design

### 4.1 API Endpoints

```
POST   /api/v1/auth/verify                    # Verify Firebase ID token
POST   /api/v1/groups                         # Create group (first user)
GET    /api/v1/groups/{groupId}               # Get group info
POST   /api/v1/groups/{groupId}/invitations   # Create invitation (admin)
GET    /api/v1/groups/{groupId}/invitations   # List invitations (admin)
DELETE /api/v1/groups/{groupId}/invitations/{invitationId}  # Revoke (admin)
POST   /api/v1/invitations/{token}/accept     # Accept invitation
GET    /api/v1/groups/{groupId}/members       # List members
DELETE /api/v1/groups/{groupId}/members/{uid} # Remove member (admin)

POST   /api/v1/groups/{groupId}/photos/upload-url    # Get presigned PUT URL
POST   /api/v1/groups/{groupId}/photos/complete      # Confirm upload complete
GET    /api/v1/groups/{groupId}/photos               # List photos (paginated)
GET    /api/v1/groups/{groupId}/photos/{photoId}     # Get photo metadata
POST   /api/v1/groups/{groupId}/photos/{photoId}/download-url  # Get presigned GET URL
DELETE /api/v1/groups/{groupId}/photos/{photoId}     # Delete photo (admin)

POST   /api/v1/groups/{groupId}/albums              # Create album
GET    /api/v1/groups/{groupId}/albums              # List albums
GET    /api/v1/groups/{groupId}/albums/{albumId}    # Get album with photos
PATCH  /api/v1/groups/{groupId}/albums/{albumId}    # Update album
DELETE /api/v1/groups/{groupId}/albums/{albumId}    # Delete album (admin)
POST   /api/v1/groups/{groupId}/albums/{albumId}/photos     # Add photo to album
DELETE /api/v1/groups/{groupId}/albums/{albumId}/photos/{photoId}  # Remove from album

GET    /api/v1/groups/{groupId}/storage-usage       # Get storage stats (admin)
```

### 4.2 Request/Response Schemas

#### Authentication Verification
```typescript
// POST /auth/verify
// Headers: Authorization: Bearer <firebase_id_token>
Response: {
  uid: string;
  email: string;
  displayName: string;
  groupId: string | null;
  role: 'ADMIN' | 'MEMBER';
}
```

#### Create Group
```typescript
// POST /groups
Body: { groupName: string }
Response: { groupId: string; groupName: string }
```

#### Create Invitation
```typescript
// POST /groups/{groupId}/invitations
Body: { email: string }
Response: { invitationId: string; token: string; expiresAt: string }
```

#### Get Upload URL
```typescript
// POST /groups/{groupId}/photos/upload-url
Body: { 
  fileName: string; 
  mimeType: string; 
  fileSize: number; 
  albumId?: string 
}
Response: { 
  uploadUrl: string; 
  photoId: string; 
  objectKey: string; 
  expiresAt: string 
}
```

#### Complete Upload
```typescript
// POST /groups/{groupId}/photos/complete
Body: {
  photoId: string;
  objectKey: string;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  albumId?: string;
}
Response: { photoId: string; status: 'PENDING' | 'PROCESSING' }
```

#### List Photos
```typescript
// GET /groups/{groupId}/photos?limit=20&cursor=xyz&sort=newest
Response: {
  photos: Photo[];
  nextCursor: string | null;
  hasMore: boolean;
}
```

### 4.3 Worker Middleware Pipeline

```
Request
  │
  ▼
┌─────────────────────┐
│  CORS Middleware    │  ← Handle preflight, set headers
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Auth Middleware    │  ← Verify Firebase ID token
│  - Extract token    │
│  - Verify with Firebase Admin SDK
│  - Attach uid, email to request
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Membership Check   │  ← Verify group membership
│  - Check Firestore  │
│  - Attach role, groupId
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Permission Check   │  ← Route-specific permissions
│  - Admin only?      │
│  - Owner only?      │
│  - Member allowed?  │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Route Handler      │  ← Business logic
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Response           │  ← Standardized response format
└─────────────────────┘
```

---

## 5. Authentication Workflow

### 5.1 Registration Flow

```
┌─────────┐     ┌──────────────┐     ┌─────────────┐     ┌──────────────┐
│  User   │────►│ Firebase Auth│────►│  Firestore  │────►│   Mobile     │
│  Fills  │     │  Creates     │     │  Creates    │     │  Receives    │
│  Form   │     │  Account     │     │  User Doc   │     │  ID Token    │
└─────────┘     └──────────────┘     └─────────────┘     └──────────────┘
                                                      │
                                                      ▼
┌─────────┐     ┌──────────────┐     ┌─────────────┐     ┌──────────────┐
│  User   │◄────│  Redirect to │◄────│  Check      │◄────│  Store Token │
│  Sees   │     │  Group Setup │     │  Group      │     │  Securely    │
│  Gallery│     │  or Gallery  │     │  Exists     │     │              │
└─────────┘     └──────────────┘     └─────────────┘     └──────────────┘
```

### 5.2 First User Creates Group

```
If user has no groupId in Firestore:
  1. Create group document with adminUid = user.uid
  2. Create member document with role = ADMIN
  3. Update user document with groupId
  4. Return group info to client
```

### 5.3 Session Management

- Firebase ID tokens expire in 1 hour
- Mobile app stores token in Expo SecureStore
- `getIdToken(true)` forces refresh when needed
- `onAuthStateChanged` listener maintains session across app restarts

---

## 6. Group Invitation Workflow

### 6.1 Admin Invites Member

```
Admin enters email
       │
       ▼
┌──────────────────┐
│ Workers: Create  │
│ Invitation       │
│ - Generate token │
│ - Store in FS    │
│ - Set expiry     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Send Invitation │  (Email, push notification, or share link)
│  via preferred   │
│  channel         │
└────────┬─────────┘
         │
         ▼
Friend receives invitation
         │
         ▼
┌──────────────────┐
│ Friend clicks    │
│ link / opens app │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ If not signed in │──► Sign up with SAME email
│                  │
│ If signed in     │──► Verify email matches
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Workers: Accept  │
│ Invitation       │
│ - Verify token   │
│ - Check expiry   │
│ - Add to group   │
│ - Update user    │
└────────┬─────────┘
         │
         ▼
    Success → Gallery
```

### 6.2 Invitation Security

- Token is cryptographically random (ULID or crypto.randomUUID)
- Token hashed before storing in Firestore (bcrypt or SHA-256)
- Single-use: status changes to ACCEPTED after use
- Expiry: 7 days default
- Admin can revoke before acceptance
- Duplicate prevention: check existing pending invitation for email

---

## 7. Photo Upload Workflow

### 7.1 Complete Upload Flow

```
┌─────────┐
│ User    │
│ Selects │
│ Photos  │
└────┬────┘
     │
     ▼
┌──────────────────────────────────────┐
│ Client Validation                    │
│ - Format: JPEG, PNG, WebP, HEIC      │
│ - Size: ≤ 50MB per photo             │
│ - Count: ≤ 50 per batch              │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│ For each photo: Request Upload URL   │
│ POST /photos/upload-url              │
│ Body: {fileName, mimeType, fileSize, │
│        albumId?}                     │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│ Workers: Generate Presigned PUT URL  │
│ - Verify token + membership          │
│ - Validate file type/size            │
│ - Generate photoId (ULID)            │
│ - Create objectKey                   │
│ - Return presigned URL (5 min expiry)│
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│ Client: Upload to R2                 │
│ PUT {presignedUrl}                   │
│ Body: image file                     │
│ - Show progress                      │
│ - Handle retry on failure            │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│ Client: Confirm Upload Complete      │
│ POST /photos/complete                │
│ Body: {photoId, objectKey, width,    │
│        height, fileSize, albumId?}   │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│ Workers: Validate & Process          │
│ - HEAD object in R2                  │
│ - Verify size, type match            │
│ - Create photo doc (PENDING)         │
│ - Trigger thumbnail generation       │
│ - Return photoId + status            │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│ Async: Thumbnail Generation          │
│ - Worker reads original              │
│ - Resize to max 400px                │
│ - Compress to WebP ~80% quality      │
│ - Upload thumbnail to R2             │
│ - Update photo doc (READY)           │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│ Gallery Updates                      │
│ - Real-time listener or refetch      │
│ - Show thumbnail                     │
└──────────────────────────────────────┘
```

### 7.2 Upload Resilience

| Scenario | Handling |
|----------|----------|
| Network interruption | Retry with exponential backoff (max 3) |
| Presigned URL expired | Request new URL, resume upload |
| Thumbnail generation failed | Mark photo FAILED, retry queue |
| Duplicate detection | Client-side hash (SHA-256), check before upload |
| Partial batch failure | Track per-photo status, allow retry individual |

---

## 8. Thumbnail Generation Workflow

### 8.1 Processing Pipeline

```
Photo Upload Complete
        │
        ▼
┌───────────────────┐
│ Queue Job         │  (Cloudflare Queue or Workers cron)
│ - photoId         │
│ - originalKey     │
│ - groupId         │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Worker: Process   │
│ - GET original    │
│ - Decode image    │
│ - Resize: max 400px│
│ - Encode WebP 80% │
│ - PUT thumbnail   │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Update Firestore  │
│ - thumbnailKey    │
│ - width/height    │
│ - status: READY   │
│ - processingError │  (if failed)
└───────────────────┘
```

### 8.2 Thumbnail Specifications

| Property | Value |
|----------|-------|
| Max Dimension | 400px (maintain aspect ratio) |
| Format | WebP |
| Quality | 80% |
| Target Size | 30-100 KB |
| Naming | `thumbnail.webp` |

### 8.3 Failure Handling

- Retry up to 3 times with exponential backoff
- Dead letter queue for persistent failures
- Admin can manually trigger reprocessing
- Original never modified or deleted

---

## 9. Secure Download Workflow

### 9.1 Download Flow

```
User taps Download
       │
       ▼
┌──────────────────────────────────┐
│ App: Request Download URL        │
│ POST /photos/{photoId}/download  │
└──────────────┬───────────────────┘
               │
               ▼
┌──────────────────────────────────┐
│ Workers: Verify & Generate       │
│ - Verify token + membership      │
│ - Check photo exists + not deleted│
│ - Generate presigned GET URL     │
│ - Expiry: 10 minutes             │
└──────────────┬───────────────────┘
               │
               ▼
┌──────────────────────────────────┐
│ App: Download Original           │
│ GET {presignedUrl}               │
│ - Stream to device               │
│ - Show progress                  │
└──────────────┬───────────────────┘
               │
               ▼
┌──────────────────────────────────┐
│ User saves to Photos app         │
│ (expo-media-library)             │
└──────────────────────────────────┘
```

### 9.2 Security Notes

- Presigned URLs expire in 10 minutes
- Workers validates group membership every request
- Object key includes groupId - prevents cross-group access
- No bulk download in V1

---

## 10. Photo Deletion Workflow

### 10.1 Deletion Flow (Admin Only)

```
Admin selects Delete
       │
       ▼
┌──────────────────────────────────┐
│ Confirmation Dialog              │
│ "This will remove the photo for  │
│  everyone. Continue?"            │
└──────────────┬───────────────────┘
               │ Confirm
               ▼
┌──────────────────────────────────┐
│ App: POST /photos/{photoId}      │
│ (DELETE method)                  │
└──────────────┬───────────────────┘
               │
               ▼
┌──────────────────────────────────┐
│ Workers: Verify Admin + Delete   │
│ - Verify token + admin role      │
│ - Mark photo deleted in Firestore│
│ - Delete original from R2        │
│ - Delete thumbnail from R2       │
│ - Remove from all albums         │
│ - Update counters                │
└──────────────┬───────────────────┘
               │
               ▼
┌──────────────────────────────────┐
│ Gallery Updates                  │
│ - Photo removed from UI          │
│ - Album counts updated           │
└──────────────────────────────────┘
```

### 10.2 Partial Failure Handling

- Use Firestore transaction for metadata updates
- R2 deletions are idempotent
- Background cleanup job for orphaned objects
- Soft delete (deletedAt timestamp) for audit trail

---

## 11. Security Model

### 11.1 Defense in Depth

| Layer | Mechanism |
|-------|-----------|
| **Transport** | HTTPS everywhere (Expo, Firebase, Cloudflare) |
| **Authentication** | Firebase ID tokens (JWT, RS256) |
| **Authorization** | Workers verify token + Firestore membership + role |
| **Data Access** | Firestore security rules (backup enforcement) |
| **Storage** | Private R2 bucket, presigned URLs only |
| **Secrets** | Never in client; Workers use Cloudflare secrets |

### 11.2 Key Security Principles

1. **Never trust client-provided UID/role/groupId** - Always verify via token
2. **Presigned URLs are capabilities** - Short expiry, generated after auth
3. **Private bucket** - No public read/write access ever
4. **Admin operations backend-only** - Frontend buttons are UX only
5. **Input validation** - File type, size, path traversal prevention
6. **Audit logging** - Workers log all mutating operations

### 11.3 Threat Model

| Threat | Mitigation |
|--------|------------|
| Token theft | Short-lived (1hr), SecureStore, HTTPS only |
| Presigned URL leak | 5-10 min expiry, single-use where possible |
| Unauthorized upload | Workers validates type, size, membership |
| Cross-group access | Object keys include groupId, Workers validates |
| Admin privilege escalation | Role checked in Workers + Firestore rules |
| Orphaned objects | Lifecycle rules + cleanup jobs |

---

## 12. Cost Estimation

### 12.1 Monthly Costs (5 users, 5000 photos, moderate usage)

| Service | Usage | Monthly Cost |
|---------|-------|--------------|
| **Firebase Auth** | 5 MAU | Free (Spark) |
| **Firestore** | 50K reads, 10K writes, 1GB storage | Free (Spark) |
| **Cloudflare R2** | 25 GB storage, 100K Class A, 1M Class B | ~$1.14 |
| **Cloudflare Workers** | 100K requests, 10ms CPU each | Free (100K/day) |
| **Cloudflare Images** | 5K thumbnails (if used) | ~$5-10 |
| **Total** | | **~$1-11/month** |

### 12.2 Cost Optimization Strategies

- Use Cloudflare Workers for image processing (included in free tier)
- R2 free tier: 10 GB storage, 1M Class A, 10M Class B operations
- Firestore free tier: 1 GB storage, 50K reads/day, 20K writes/day
- Monitor via Cloudflare Analytics + Firebase Console

---

## 13. Complete Folder Structure

```
private-cloud-photo-sharing/
├── app/
│   ├── _layout.tsx                    # Root layout + theme provider
│   ├── (auth)/
│   │   ├── _layout.tsx                # Auth stack layout
│   │   ├── welcome.tsx                # Welcome screen
│   │   ├── login.tsx                  # Email/password + Google login
│   │   ├── register.tsx               # Registration
│   │   └── forgot-password.tsx        # Password reset
│   ├── (tabs)/
│   │   ├── _layout.tsx                # Tab navigation
│   │   ├── index.tsx                  # Memories (gallery)
│   │   ├── albums.tsx                 # Albums list
│   │   ├── albums/
│   │   │   ├── [albumId].tsx          # Album detail
│   │   │   └── create.tsx             # Create album
│   │   ├── upload.tsx                 # Upload screen
│   │   ├── settings.tsx               # Settings
│   │   ├── settings/
│   │   │   ├── group.tsx              # Group management (admin)
│   │   │   ├── members.tsx            # Member management
│   │   │   ├── invitations.tsx        # Invitation management
│   │   │   ├── storage.tsx            # Storage usage
│   │   │   └── account.tsx            # Account settings
│   │   └── photos/
│   │       └── [photoId].tsx          # Photo viewer
│   └── +not-found.tsx                 # 404 screen
│
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Avatar.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── LoadingSkeleton.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── TabIcons.tsx
│   │   │   └── Toast.tsx
│   │   ├── gallery/
│   │   │   ├── GalleryGrid.tsx
│   │   │   ├── GalleryItem.tsx
│   │   │   ├── PhotoViewer.tsx
│   │   │   └── ZoomableImage.tsx
│   │   ├── albums/
│   │   │   ├── AlbumCard.tsx
│   │   │   ├── AlbumGrid.tsx
│   │   │   ├── AlbumCover.tsx
│   │   │   └── AddToAlbumModal.tsx
│   │   └── upload/
│   │       ├── UploadZone.tsx
│   │       ├── UploadQueue.tsx
│   │       ├── UploadProgress.tsx
│   │       └── ImagePicker.tsx
│   │
│   ├── features/
│   │   ├── authentication/
│   │   │   ├── authService.ts         # Firebase auth wrapper
│   │   │   ├── useAuth.ts             # Auth hook
│   │   │   └── googleAuth.ts          # Google sign-in config
│   │   ├── groups/
│   │   │   ├── groupService.ts
│   │   │   ├── useGroup.ts
│   │   │   ├── useMembers.ts
│   │   │   └── useInvitations.ts
│   │   ├── photos/
│   │   │   ├── photoService.ts
│   │   │   ├── usePhotos.ts
│   │   │   ├── usePhotoUpload.ts
│   │   │   ├── usePhotoViewer.ts
│   │   │   └── usePhotoDownload.ts
│   │   ├── albums/
│   │   │   ├── albumService.ts
│   │   │   ├── useAlbums.ts
│   │   │   └── useAlbumPhotos.ts
│   │   └── members/
│   │       ├── memberService.ts
│   │       └── useMemberActions.ts
│   │
│   ├── services/
│   │   ├── firebase/
│   │   │   ├── config.ts              # Firebase init
│   │   │   ├── firestore.ts           # Firestore helpers
│   │   │   └── securityRules.ts       # Rule testing utilities
│   │   ├── cloudflare/
│   │   │   ├── apiClient.ts           # API client (EXISTING)
│   │   │   ├── r2Client.ts            # Direct R2 operations (if needed)
│   │   │   └── types.ts               # API types
│   │   └── storage/
│   │       ├── imageCache.ts          # Controlled caching
│   │       └── mediaLibrary.ts        # Save to device
│   │
│   ├── hooks/
│   │   ├── useAsync.ts
│   │   ├── useDebounce.ts
│   │   ├── useImageDimensions.ts
│   │   ├── useKeyboardOffset.ts
│   │   └── usePermissions.ts
│   │
│   ├── contexts/
│   │   ├── ThemeContext.tsx           # Theme provider (EXISTING)
│   │   ├── AuthContext.tsx            # Auth state (if needed)
│   │   └── GroupContext.tsx           # Current group state
│   │
│   ├── types/
│   │   ├── auth.ts
│   │   ├── group.ts
│   │   ├── photo.ts
│   │   ├── album.ts
│   │   ├── invitation.ts
│   │   └── api.ts
│   │
│   ├── constants/
│   │   ├── colors.ts                  # Color palette (EXISTING)
│   │   ├── spacing.ts                 # Spacing system (EXISTING)
│   │   ├── typography.ts              # Typography (EXISTING)
│   │   ├── config.ts                  # App constants
│   │   └── validation.ts              # Validation rules
│   │
│   ├── utils/
│   │   ├── date.ts
│   │   ├── file.ts
│   │   ├── hash.ts
│   │   ├── ulid.ts
│   │   └── validation.ts
│   │
│   ├── theme/
│   │   └── index.ts                   # Theme exports (EXISTING)
│   │
│   └── validation/
│       ├── schemas.ts                 # Zod schemas
│       └── validators.ts
│
├── workers/
│   ├── package.json
│   ├── tsconfig.json
│   ├── wrangler.toml
│   ├── src/
│   │   ├── index.ts                   # Worker entry point
│   │   ├── auth/
│   │   │   ├── firebaseAdmin.ts       # Firebase Admin SDK init
│   │   │   ├── verifyToken.ts         # Token verification middleware
│   │   │   └── types.ts
│   │   ├── middleware/
│   │   │   ├── cors.ts
│   │   │   ├── auth.ts
│   │   │   ├── membership.ts
│   │   │   ├── permissions.ts
│   │   │   └── validation.ts
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── groups.ts
│   │   │   ├── invitations.ts
│   │   │   ├── members.ts
│   │   │   ├── photos.ts
│   │   │   ├── albums.ts
│   │   │   └── storage.ts
│   │   ├── r2/
│   │   │   ├── client.ts              # R2 client
│   │   │   ├── presignedUrls.ts       # URL generation
│   │   │   ├── operations.ts          # Upload/delete helpers
│   │   │   └── cleanup.ts             # Orphaned object cleanup
│   │   ├── image-processing/
│   │   │   ├── thumbnail.ts           # Thumbnail generation
│   │   │   ├── queue.ts               # Processing queue
│   │   │   └── sharp.ts               # Sharp wrapper
│   │   ├── permissions/
│   │   │   ├── roles.ts
│   │   │   └── checks.ts
│   │   └── utils/
│   │       ├── errors.ts
│   │       ├── response.ts
│   │       └── validation.ts
│   └── tests/
│       ├── auth.test.ts
│       ├── photos.test.ts
│       └── permissions.test.ts
│
├── firebase/
│   ├── firestore.rules                # Security rules
│   ├── firestore.indexes.json         # Composite indexes
│   └── firebase.json                  # Firebase config
│
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── __mocks__/
│
├── docs/
│   ├── API.md
│   ├── DEPLOYMENT.md
│   └── SECURITY.md
│
├── .env.example
├── .env.local                         # Not committed
├── app.json
├── package.json
├── tsconfig.json
├── DESIGN.md
├── ARCHITECTURE.md                    # This file
└── README.md
```

---

## 14. Milestone-Based Implementation Roadmap

### Phase 1: Project Foundation ✅ PARTIALLY COMPLETE
- [x] Expo initialization with TypeScript
- [x] Project structure (folders created)
- [x] Theme system (colors, spacing, typography)
- [x] Basic navigation (auth stack, tabs)
- [x] Core components (Button, Input, LoadingSkeleton, EmptyState, TabIcons)
- [ ] Firebase configuration (config exists, needs real values)
- [ ] Cloudflare configuration (wrangler.toml, secrets)
- [ ] Design system documentation

**Remaining**: Firebase project setup, Cloudflare account setup, environment variables

### Phase 2: Authentication ✅ MOSTLY COMPLETE
- [x] Email/password registration
- [x] Email/password login
- [x] Google Sign-In (configured, needs webClientId)
- [x] Password reset flow
- [x] Session persistence (SecureStore)
- [x] Auth context/hook
- [ ] Email verification enforcement
- [ ] Account deletion

**Status**: Ready for testing with real Firebase config

### Phase 3: Group Management ⬜ NOT STARTED
- [ ] Group creation (first user becomes admin)
- [ ] Group document in Firestore
- [ ] Member subcollection with roles
- [ ] Invitation system
  - [ ] Admin creates invitation
  - [ ] Invitation token generation
  - [ ] Invitation acceptance flow
  - [ ] Invitation expiry/revocation
- [ ] Member list screen
- [ ] Admin: remove member
- [ ] Group settings screen

**Dependencies**: Phase 1 complete, Firestore rules deployed

### Phase 4: Cloudflare R2 Integration ⬜ NOT STARTED
- [ ] Create R2 bucket (`private-friends-photos`)
- [ ] Configure CORS for mobile app
- [ ] Cloudflare Workers project setup
- [ ] Firebase Admin SDK in Workers
- [ ] Token verification middleware
- [ ] Membership verification middleware
- [ ] Permission checking middleware
- [ ] Presigned URL generation (PUT for upload, GET for download)
- [ ] R2 object key structure implementation
- [ ] Temporary upload cleanup (lifecycle rules)

**Dependencies**: Cloudflare account, Phase 3 (groupId needed)

### Phase 5: Image Processing ⬜ NOT STARTED
- [ ] Thumbnail generation Worker
- [ ] Sharp/Wasm image processing in Workers
- [ ] Processing queue (Cloudflare Queues or cron)
- [ ] Processing status tracking (PENDING→PROCESSING→READY/FAILED)
- [ ] Failure retry logic
- [ ] Manual reprocessing trigger

**Dependencies**: Phase 4 complete

### Phase 6: Shared Gallery ✅ PARTIALLY COMPLETE
- [x] Three-column grid layout
- [x] Thumbnail rendering
- [x] Newest/oldest sorting
- [x] Pagination (load more)
- [x] Pull-to-refresh
- [x] Loading skeletons
- [x] Empty states
- [x] Error handling
- [ ] Real-time updates (Firestore listeners)
- [ ] Photo viewer screen
  - [ ] Full-screen image
  - [ ] Pinch-to-zoom
  - [ ] Swipe navigation
  - [ ] Metadata display
  - [ ] Download button
- [ ] Individual photo download

**Status**: Gallery screen exists, needs photo viewer and download

### Phase 7: Albums ⬜ NOT STARTED
- [ ] Album creation screen
- [ ] Albums list screen
- [ ] Album detail screen (grid of photos)
- [ ] Add existing photos to album
- [ ] Remove photos from album
- [ ] Change album cover
- [ ] Album deletion (admin only)
- [ ] Photo can belong to multiple albums

**Dependencies**: Phase 6 (photo viewer), Phase 3 (groups)

### Phase 8: Permissions & Security ⬜ NOT STARTED
- [ ] Admin-only delete photo (backend enforced)
- [ ] Admin-only invite/remove members
- [ ] Admin-only delete albums
- [ ] Member restrictions enforced in Workers
- [ ] Firestore security rules deployment
- [ ] Security testing
  - [ ] Token validation tests
  - [ ] Cross-group access tests
  - [ ] Presigned URL expiry tests
  - [ ] Role escalation tests

**Dependencies**: All previous phases

### Phase 9: Optimization & Polish ⬜ NOT STARTED
- [ ] Image caching strategy (Expo Image cache)
- [ ] Cache clearing functionality
- [ ] Storage usage display (admin settings)
- [ ] Download optimization (resumable, progress)
- [ ] Error handling refinement
- [ ] Offline support (queue uploads)
- [ ] Performance profiling
- [ ] Memory optimization (FlatList props)

### Phase 10: Testing ⬜ NOT STARTED
- [ ] Unit tests (Jest + React Native Testing Library)
- [ ] Integration tests (Firebase Emulator)
- [ ] Workers tests (Cloudflare Workers testing)
- [ ] E2E tests (Playwright/Detox)
- [ ] Security test suite

### Phase 11: Deployment ⬜ NOT STARTED
- [ ] Android build (EAS Build)
- [ ] iOS build (EAS Build)
- [ ] Production Firebase config
- [ ] Production Cloudflare Workers deploy
- [ ] Production R2 bucket
- [ ] Final security audit
- [ ] App Store / Play Store submission

---

## 15. Architecture Trade-offs

### 15.1 Firebase + Cloudflare Hybrid vs. Single Platform

| Approach | Pros | Cons |
|----------|------|------|
| **Hybrid (Chosen)** | Best of both: Auth/DB from Firebase, cheap storage from R2 | Two platforms to manage, token passing complexity |
| **Firebase Only** | Single platform, integrated storage | Firebase Storage expensive at scale, no R2 free tier |
| **Cloudflare Only** | Single platform, Workers can do auth | No managed auth (build yourself), no managed DB |

**Decision**: Hybrid chosen for cost optimization and leveraging each platform's strengths.

### 15.2 Presigned URLs vs. Proxy Through Workers

| Approach | Pros | Cons |
|----------|------|------|
| **Presigned URLs (Chosen)** | Direct client→R2, no bandwidth through Workers, scalable | URL expiry management, capability-based security |
| **Proxy Through Workers** | Simpler client, full control | Workers bandwidth costs, latency, scaling limits |

**Decision**: Presigned URLs for upload/download; Workers only for auth + metadata.

### 15.3 Client-Side vs. Server-Side Thumbnail Generation

| Approach | Pros | Cons |
|----------|------|------|
| **Server-Side (Chosen)** | Consistent quality, no client battery drain, original preserved | Processing latency, queue management |
| **Client-Side** | Immediate thumbnail, no queue | Battery drain, inconsistent quality, larger uploads |

**Decision**: Server-side for quality consistency and phone storage optimization.

### 15.4 Real-Time Listeners vs. Polling

| Approach | Pros | Cons |
|----------|------|------|
| **Real-Time (Firestore)** | Instant updates, efficient | Connection overhead, cost at scale |
| **Polling** | Simple, predictable cost | Stale data, battery drain |

**Decision**: Real-time for gallery (small user base), polling fallback.

### 15.5 Single Group vs. Multi-Group Architecture

| Approach | Pros | Cons |
|----------|------|------|
| **Single Group (Chosen)** | Simpler data model, simpler permissions, matches requirement | Not extensible |
| **Multi-Group** | Future-proof | Complex permissions, over-engineering for V1 |

**Decision**: Single group hardcoded for V1 per requirements.

---

## 16. Next Steps

### Immediate Actions Required

1. **Firebase Project Setup**
   - Create Firebase project
   - Enable Authentication (Email/Password, Google)
   - Create Firestore database
   - Copy config to `.env.local`

2. **Cloudflare Setup**
   - Create Cloudflare account
   - Create R2 bucket: `private-friends-photos`
   - Create Workers project
   - Configure secrets (Firebase Admin SDK credentials)

3. **Deploy Firestore Rules & Indexes**
   - Run `firebase deploy --only firestore:rules,firestore:indexes`

4. **Test Authentication Flow**
   - Run app with real Firebase config
   - Test registration, login, Google auth

### Approval Requested

Please review this architecture document and confirm:
1. The hybrid Firebase + Cloudflare approach
2. The database design and security rules
3. The R2 bucket structure
4. The API endpoint design
5. The implementation roadmap and priorities

Once approved, I'll begin implementation starting with **Phase 3: Group Management** (creating the group creation flow, invitations, and member management) and **Phase 4: Cloudflare R2 Integration** in parallel.