# Private Cloud Photo Sharing

A private photo-sharing mobile application for exactly five college friends. Built with React Native (Expo), Firebase, and Cloudflare Workers + R2.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        MOBILE APPLICATION (React Native / Expo)             │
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

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Hybrid Firebase + Cloudflare** | Best of both: Auth/DB from Firebase, cheap storage from R2 |
| **Presigned URLs** | Direct client→R2 upload/download, no bandwidth through Workers |
| **Server-side thumbnails** | Consistent quality, no client battery drain, original preserved |
| **Single group (hardcoded)** | Matches requirement: exactly 5 friends, one shared group |
| **Firestore security rules** | Defense in depth - backup enforcement at DB level |

---

## Project Structure

```
private-cloud-photo-sharing/
├── app/                          # Expo Router pages
│   ├── (auth)/                   # Auth stack (login, register, welcome)
│   ├── (tabs)/                   # Main app tabs
│   │   ├── index.tsx             # Memories (gallery)
│   │   ├── albums.tsx            # Albums list
│   │   ├── upload.tsx            # Photo upload
│   │   └── settings.tsx          # Settings (group, members, storage)
│   └── _layout.tsx               # Root layout + providers
│
├── src/
│   ├── components/               # Reusable UI components
│   ├── features/                 # Feature-based modules
│   │   ├── authentication/       # Auth service, hooks, Google sign-in
│   │   ├── groups/               # Group, member, invitation services
│   │   ├── photos/               # Photo service, upload, viewer, download
│   │   └── albums/               # Album service, hooks
│   ├── services/
│   │   ├── firebase/             # Firebase config, Firestore helpers
│   │   └── cloudflare/           # API client for Workers
│   ├── hooks/                    # Custom React hooks
│   ├── contexts/                 # React contexts (Theme, Auth, Group)
│   ├── types/                    # TypeScript type definitions
│   ├── utils/                    # Utility functions
│   └── theme/                    # Design system (colors, spacing, typography)
│
├── workers/                      # Cloudflare Workers backend
│   ├── src/
│   │   ├── routes/               # API route handlers
│   │   │   ├── auth.ts           # Token verification, profile sync
│   │   │   ├── groups.ts         # Group CRUD, settings
│   │   │   ├── invitations.ts    # Invitation create/list/revoke/accept
│   │   │   ├── members.ts        # Member list, remove, role update
│   │   │   ├── photos.ts         # Upload URLs, complete, list, download, delete
│   │   │   ├── albums.ts         # Album CRUD, photo management
│   │   │   └── storage.ts        # Storage usage, cleanup
│   │   ├── middleware/           # Auth, membership, CORS, rate limiting
│   │   ├── r2/                   # R2 client, presigned URLs
│   │   ├── image-processing/     # Thumbnail generation (Sharp), queue
│   │   ├── auth/                 # Firebase Admin SDK init
│   │   └── utils/                # Errors, responses, validation
│   ├── package.json
│   ├── wrangler.toml
│   └── tsconfig.json
│
├── firebase/                     # Firebase configuration (to be created)
│   ├── firestore.rules           # Security rules
│   ├── firestore.indexes.json    # Composite indexes
│   └── firebase.json
│
├── tests/                        # E2E and integration tests
├── docs/                         # Additional documentation
├── assets/                       # Images, icons, fonts
├── ARCHITECTURE.md               # Complete system architecture
├── DESIGN.md                     # Design system documentation
├── app.json                      # Expo config
├── package.json
└── tsconfig.json
```

---

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm (recommended) or npm
- Expo CLI: `npm install -g expo-cli`
- Wrangler CLI: `npm install -g wrangler`
- Firebase CLI: `npm install -g firebase-tools`
- Cloudflare account with R2 enabled
- Firebase project

### 1. Clone and Install

```bash
# Frontend
cd private-cloud-photo-sharing
pnpm install

# Backend
cd workers
pnpm install
```

### 2. Configure Environment Variables

**Frontend** (`.env.local` in project root):
```bash
# Firebase (get from Firebase Console > Project Settings)
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef

# Google Sign-In (Firebase Console > Authentication > Google > Web SDK)
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_google_client_id.apps.googleusercontent.com

# Cloudflare Workers API
EXPO_PUBLIC_API_BASE_URL=https://your-worker.your-subdomain.workers.dev/api/v1
```

**Backend** (set via Wrangler secrets):
```bash
cd workers

# Firebase Admin SDK (Firebase Console > Project Settings > Service Accounts)
wrangler secret put FIREBASE_PROJECT_ID
wrangler secret put FIREBASE_CLIENT_EMAIL
wrangler secret put FIREBASE_PRIVATE_KEY

# Cloudflare R2 (Cloudflare Dashboard > R2 > Manage R2 API Tokens)
wrangler secret put R2_ACCOUNT_ID
wrangler secret put R2_ACCESS_KEY_ID
wrangler secret put R2_SECRET_ACCESS_KEY
wrangler secret put R2_BUCKET_NAME
```

### 3. Firebase Setup

```bash
# Login and select project
firebase login
firebase use your-project-id

# Deploy security rules and indexes
firebase deploy --only firestore:rules,firestore:indexes
```

### 4. Cloudflare R2 Setup

```bash
# Create buckets
wrangler r2 bucket create private-friends-photos
wrangler r2 bucket create private-friends-photos-prod

# Configure CORS (create cors.json first)
wrangler r2 bucket cors put private-friends-photos --rules-file cors.json
```

**cors.json**:
```json
[
  {
    "AllowedOrigins": [
      "http://localhost:8081",
      "exp://localhost:8081",
      "https://your-app.pages.dev"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

### 5. Run Locally

```bash
# Terminal 1: Firebase Emulators (optional but recommended)
firebase emulators:start --only auth,firestore

# Terminal 2: Cloudflare Workers
cd workers && pnpm dev

# Terminal 3: Expo App
cd .. && pnpm start
```

---

## Development Workflow

### Frontend Commands
```bash
pnpm start          # Start Expo dev server
pnpm android        # Run on Android emulator/device
pnpm ios            # Run on iOS simulator/device
pnpm web            # Run in browser
pnpm lint           # Run ESLint
pnpm lint:fix       # Auto-fix ESLint issues
pnpm format         # Format with Prettier
pnpm typecheck      # TypeScript check
pnpm test           # Run Jest tests
pnpm test:watch     # Watch mode
pnpm test:coverage  # Coverage report
```

### Backend Commands
```bash
cd workers
pnpm dev            # Local dev server (localhost:8787)
pnpm deploy         # Deploy to staging
pnpm deploy:prod    # Deploy to production
pnpm typecheck      # TypeScript check
pnpm test           # Run Vitest tests
pnpm cf-typegen     # Generate TypeScript types from bindings
```

---

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/verify` | Verify Firebase ID token |
| POST | `/api/v1/auth/sync` | Sync user profile with Firestore |
| GET | `/api/v1/auth/profile` | Get current user profile |
| PATCH | `/api/v1/auth/profile` | Update user profile |
| DELETE | `/api/v1/auth/account` | Delete account |

### Groups
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/groups` | Create group (first user = admin) |
| GET | `/api/v1/groups/:groupId` | Get group info |
| PATCH | `/api/v1/groups/:groupId` | Update settings (admin) |
| GET | `/api/v1/groups/:groupId/storage-usage` | Get storage usage (admin) |

### Invitations
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/groups/:groupId/invitations` | Create invitation (admin) |
| GET | `/api/v1/groups/:groupId/invitations` | List invitations (admin) |
| DELETE | `/api/v1/groups/:groupId/invitations/:invitationId` | Revoke (admin) |
| POST | `/api/v1/invitations/:token/accept` | Accept invitation |

### Members
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/groups/:groupId/members` | List members |
| DELETE | `/api/v1/groups/:groupId/members/:uid` | Remove member (admin) |
| PATCH | `/api/v1/groups/:groupId/members/:uid/role` | Update role (admin) |

### Photos
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/groups/:groupId/photos/upload-url` | Get presigned PUT URL |
| POST | `/api/v1/groups/:groupId/photos/complete` | Confirm upload complete |
| GET | `/api/v1/groups/:groupId/photos` | List photos (paginated) |
| GET | `/api/v1/groups/:groupId/photos/:photoId` | Get photo metadata |
| POST | `/api/v1/groups/:groupId/photos/:photoId/download-url` | Get presigned GET URL |
| DELETE | `/api/v1/groups/:groupId/photos/:photoId` | Delete photo (admin) |

### Albums
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/groups/:groupId/albums` | Create album |
| GET | `/api/v1/groups/:groupId/albums` | List albums |
| GET | `/api/v1/groups/:groupId/albums/:albumId` | Get album with photos |
| PATCH | `/api/v1/groups/:groupId/albums/:albumId` | Update album (creator/admin) |
| DELETE | `/api/v1/groups/:groupId/albums/:albumId` | Delete album (admin) |
| POST | `/api/v1/groups/:groupId/albums/:albumId/photos` | Add photo to album |
| DELETE | `/api/v1/groups/:groupId/albums/:albumId/photos/:photoId` | Remove photo from album |

---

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

---

## Security

- **Transport**: HTTPS everywhere (Expo, Firebase, Cloudflare)
- **Authentication**: Firebase ID tokens (JWT, RS256, 1hr expiry)
- **Authorization**: Workers verify token + Firestore membership + role
- **Data Access**: Firestore security rules (backup enforcement)
- **Storage**: Private R2 bucket, presigned URLs only (5-10 min expiry)
- **Secrets**: Never in client; Workers use Cloudflare secrets
- **Input Validation**: File type, size, path traversal prevention via Zod

---

## Cost Estimation (5 users, 5000 photos)

| Service | Monthly Cost |
|---------|--------------|
| Firebase Auth | Free (Spark) |
| Firestore | Free (Spark: 1GB, 50K reads/day) |
| Cloudflare R2 | ~$1.14 (25GB storage, 100K Class A, 1M Class B) |
| Cloudflare Workers | Free (100K requests/day) |
| **Total** | **~$1.14/month** |

---

## Deployment

### Production Build

```bash
# Backend
cd workers
pnpm run deploy:prod

# Frontend
cd ..
eas build --platform all --profile production
```

### App Store Submission

```bash
eas submit --platform ios
eas submit --platform android
```

---

## Testing

```bash
# Frontend unit tests
pnpm test

# Backend unit tests
cd workers && pnpm test

# E2E tests (when implemented)
pnpm test:e2e
```

---

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Complete system architecture
- [DESIGN.md](./DESIGN.md) - Design system documentation
- [workers/README.md](./workers/README.md) - Backend-specific docs

---

## License

MIT License - see [LICENSE](./LICENSE) for details.

---

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and typecheck
5. Submit a pull request

---

## Support

For issues and questions, please open a GitHub issue.