# Cloudflare Workers Backend

Backend API for Private Cloud Photo Sharing app.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Cloudflare Workers                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Auth      │  │   Routes    │  │   Services              │  │
│  │   Middleware│  │  (groups,   │  │  - Firebase Admin SDK   │  │
│  │             │  │   photos,   │  │  - R2 Storage           │  │
│  │             │  │   albums,   │  │  - Thumbnail Generation │  │
│  │             │  │   members,  │  │  - Presigned URLs       │  │
│  │             │  │   invitations)          │                     │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │   Firebase        │
                    │   Firestore       │
                    └───────────────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │   Cloudflare R2   │
                    │   (Private Bucket)│
                    └───────────────────┘
```

## Setup

### 1. Install Dependencies

```bash
cd workers
npm install
```

### 2. Configure Environment Variables

Copy the example and fill in your values:

```bash
cp .env.example .env.local  # Not committed
```

Required secrets (set via Wrangler or Cloudflare Dashboard):

```bash
# Firebase Admin SDK
wrangler secret put FIREBASE_PROJECT_ID
wrangler secret put FIREBASE_CLIENT_EMAIL
wrangler secret put FIREBASE_PRIVATE_KEY

# Cloudflare R2
wrangler secret put R2_ACCOUNT_ID
wrangler secret put R2_ACCESS_KEY_ID
wrangler secret put R2_SECRET_ACCESS_KEY
wrangler secret put R2_BUCKET_NAME
```

### 3. Create R2 Bucket

```bash
wrangler r2 bucket create private-friends-photos
wrangler r2 bucket create private-friends-photos-prod
```

### 4. Configure CORS for R2 Bucket

Create `cors.json`:
```json
[
  {
    "AllowedOrigins": ["http://localhost:8081", "exp://localhost:8081", "https://your-app.pages.dev"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Apply:
```bash
wrangler r2 bucket cors put private-friends-photos --rules-file cors.json
```

### 5. Deploy Firestore Rules & Indexes

```bash
# From project root
firebase deploy --only firestore:rules,firestore:indexes
```

## Development

### Run Local Dev Server

```bash
npm run dev
```

This starts the worker at `http://localhost:8787` with local bindings.

### Type Checking

```bash
npm run typecheck
```

### Run Tests

```bash
npm test
npm run test:watch
```

### Generate TypeScript Types

```bash
npm run cf-typegen
```

## Deployment

### Deploy to Staging

```bash
npm run deploy
```

### Deploy to Production

```bash
npm run deploy:prod
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/verify` - Verify Firebase ID token
- `POST /api/v1/auth/sync` - Sync user profile
- `GET /api/v1/auth/profile` - Get user profile
- `PATCH /api/v1/auth/profile` - Update user profile
- `DELETE /api/v1/auth/account` - Delete account

### Groups
- `POST /api/v1/groups` - Create group (first user becomes admin)
- `GET /api/v1/groups/:groupId` - Get group info
- `PATCH /api/v1/groups/:groupId` - Update group settings (admin)
- `GET /api/v1/groups/:groupId/storage-usage` - Get storage usage (admin)

### Invitations
- `POST /api/v1/groups/:groupId/invitations` - Create invitation (admin)
- `GET /api/v1/groups/:groupId/invitations` - List invitations (admin)
- `DELETE /api/v1/groups/:groupId/invitations/:invitationId` - Revoke invitation (admin)
- `POST /api/v1/invitations/:token/accept` - Accept invitation

### Members
- `GET /api/v1/groups/:groupId/members` - List members
- `DELETE /api/v1/groups/:groupId/members/:uid` - Remove member (admin)
- `PATCH /api/v1/groups/:groupId/members/:uid/role` - Update member role (admin)

### Photos
- `POST /api/v1/groups/:groupId/photos/upload-url` - Get presigned PUT URL
- `POST /api/v1/groups/:groupId/photos/complete` - Confirm upload complete
- `GET /api/v1/groups/:groupId/photos` - List photos (paginated)
- `GET /api/v1/groups/:groupId/photos/:photoId` - Get photo metadata
- `POST /api/v1/groups/:groupId/photos/:photoId/download-url` - Get presigned GET URL
- `DELETE /api/v1/groups/:groupId/photos/:photoId` - Delete photo (admin)

### Albums
- `POST /api/v1/groups/:groupId/albums` - Create album
- `GET /api/v1/groups/:groupId/albums` - List albums
- `GET /api/v1/groups/:groupId/albums/:albumId` - Get album with photos
- `PATCH /api/v1/groups/:groupId/albums/:albumId` - Update album (creator/admin)
- `DELETE /api/v1/groups/:groupId/albums/:albumId` - Delete album (admin)
- `POST /api/v1/groups/:groupId/albums/:albumId/photos` - Add photo to album
- `DELETE /api/v1/groups/:groupId/albums/:albumId/photos/:photoId` - Remove photo from album

### Storage
- `GET /api/v1/groups/:groupId/storage-usage` - Get storage usage (admin)
- `POST /api/v1/groups/:groupId/storage/cleanup` - Cleanup temporary uploads (admin)
- `GET /api/v1/storage/stats` - Overall storage stats (admin)

## Authentication

All endpoints (except `/health` and `/api/v1/auth/verify`) require a valid Firebase ID token in the Authorization header:

```
Authorization: Bearer <firebase_id_token>
```

The token is verified using Firebase Admin SDK. The decoded user info is attached to the request context.

## Authorization

- **Member**: Can read group data, upload photos, create albums (if allowed), add photos to albums
- **Admin**: All member permissions + manage members, manage invitations, delete photos/albums, update group settings

## Photo Upload Flow

```
1. Client → POST /photos/upload-url
   Returns: { uploadUrl, photoId, objectKey, expiresAt }

2. Client → PUT uploadUrl (direct to R2)
   Body: image file

3. Client → POST /photos/complete
   Body: { photoId, objectKey, width, height, fileSizeBytes, ... }
   Returns: { photoId, status: 'PROCESSING' }

4. Worker (async) → Generate thumbnail
   - Fetches original from R2
   - Resizes to 400px max, WebP 80% quality
   - Uploads thumbnail to R2
   - Updates photo status to 'READY'

5. Client → GET /photos (polling or real-time)
   Returns photos with thumbnail URLs
```

## Thumbnail Generation

Thumbnails are generated asynchronously using Sharp (WASM) in Cloudflare Workers.

Configuration:
- Max dimension: 400px (maintains aspect ratio)
- Format: WebP
- Quality: 80%
- Target size: 30-100 KB

Processing is triggered after upload confirmation. A cron job (every 5 minutes) processes stuck jobs.

## Presigned URLs

- **Upload URLs**: 5 minutes expiry, PUT method
- **Download URLs**: 10 minutes expiry, GET method
- Generated using AWS SDK v3 with SigV4 signing

## Cron Jobs

Scheduled via `wrangler.toml`:
- Every 5 minutes: Process stuck thumbnail jobs, cleanup old jobs, cleanup temporary uploads

## Rate Limiting

Default: 200 requests/minute per IP (in-memory, use KV for production)

## Error Responses

All errors follow consistent format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "requestId": "uuid"
  }
}
```

Common error codes:
- `AUTHENTICATION_ERROR` (401)
- `AUTHORIZATION_ERROR` (403)
- `VALIDATION_ERROR` (400)
- `NOT_FOUND` (404)
- `CONFLICT` (409)
- `RATE_LIMIT_EXCEEDED` (429)
- `INTERNAL_ERROR` (500)

## Security

- All communication over HTTPS
- Firebase ID tokens verified on every request
- Group membership verified for all group-scoped endpoints
- Role-based access control (admin vs member)
- Private R2 bucket - no public access
- Presigned URLs with short expiry
- Input validation with Zod
- Security headers (CSP, X-Frame-Options, etc.)

## Monitoring

- Request IDs for tracing (X-Request-ID header)
- Structured logging to console
- Cloudflare Workers Analytics
- Firebase Console for Firestore metrics

## Cost Optimization

- R2: ~$1.14/month for 25GB storage, 100K Class A, 1M Class B operations
- Workers: Free tier (100K requests/day)
- Firestore: Free tier (1GB storage, 50K reads/day, 20K writes/day)
- Thumbnail processing: Included in Workers free tier