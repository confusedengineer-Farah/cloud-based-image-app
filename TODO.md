# TODO: Production Deployment Checklist

Tasks you need to complete manually. Each item includes the file path and what to do.

---

## 1. Firebase Project Setup

### Create Firebase Project
- **Action**: Go to [Firebase Console](https://console.firebase.google.com) → "Add project"
- **Name**: `private-cloud-photo-sharing` (or your preferred name)
- **Enable**: Google Analytics (optional)

### Enable Authentication
- **Path**: Firebase Console → Authentication → Sign-in method
- **Enable**:
  - Email/Password
  - Google (add authorized domain: `your-project.firebaseapp.com`)
- **Copy**: Web SDK configuration for Google Client ID

### Create Firestore Database
- **Path**: Firebase Console → Firestore Database → "Create database"
- **Mode**: Start in **production mode** (rules will be deployed)
- **Location**: Choose closest to your users

### Get Firebase Config
- **Path**: Firebase Console → Project Settings (gear icon) → General → Your apps → Web app (`</>`)
- **Copy** these values to frontend `.env.local`:
  - `EXPO_PUBLIC_FIREBASE_API_KEY`
  - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
  - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `EXPO_PUBLIC_FIREBASE_APP_ID`

### Generate Firebase Admin SDK Key
- **Path**: Firebase Console → Project Settings → Service Accounts → "Generate new private key"
- **Save** as JSON (keep secure!)
- **Extract** these values for Wrangler secrets:
  - `project_id` → `FIREBASE_PROJECT_ID`
  - `client_email` → `FIREBASE_CLIENT_EMAIL`
  - `private_key` → `FIREBASE_PRIVATE_KEY` (include `\n` newlines)

---

## 2. Cloudflare Setup

### Create R2 Buckets
```bash
wrangler r2 bucket create private-friends-photos
wrangler r2 bucket create private-friends-photos-prod
```

### Configure R2 CORS
**File**: `cors.json` (create in project root)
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
**Apply**:
```bash
wrangler r2 bucket cors put private-friends-photos --rules-file cors.json
wrangler r2 bucket cors put private-friends-photos-prod --rules-file cors.json
```

### Create R2 API Token
- **Path**: Cloudflare Dashboard → R2 → "Manage R2 API Tokens" → "Create API token"
- **Permissions**: Object Read & Write
- **Copy** these for Wrangler secrets:
  - `R2_ACCOUNT_ID` (from URL or Account ID in dashboard)
  - `R2_ACCESS_KEY_ID`
  - `R2_SECRET_ACCESS_KEY`
  - `R2_BUCKET_NAME` = `private-friends-photos`

---

## 3. Set Wrangler Secrets

Run these in `workers/` directory:

```bash
cd workers

# Firebase Admin SDK
wrangler secret put FIREBASE_PROJECT_ID
# Enter: your-project-id

wrangler secret put FIREBASE_CLIENT_EMAIL
# Enter: firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com

wrangler secret put FIREBASE_PRIVATE_KEY
# Enter: (paste entire private key WITH \n newlines, including BEGIN/END lines)

# Cloudflare R2
wrangler secret put R2_ACCOUNT_ID
# Enter: your-account-id

wrangler secret put R2_ACCESS_KEY_ID
# Enter: your-access-key-id

wrangler secret put R2_SECRET_ACCESS_KEY
# Enter: your-secret-access-key

wrangler secret put R2_BUCKET_NAME
# Enter: private-friends-photos
```

### Verify Secrets
```bash
wrangler secret list
```

---

## 4. Deploy Firestore Rules & Indexes

**Files to verify exist** (should be in `firebase/` directory):
- `firebase/firestore.rules` - from ARCHITECTURE.md
- `firebase/firestore.indexes.json` - from ARCHITECTURE.md
- `firebase/firebase.json`

**Deploy**:
```bash
cd private-cloud-photo-sharing  # project root
firebase deploy --only firestore:rules,firestore:indexes
```

**Verify** in Firebase Console → Firestore → Rules / Indexes tabs.

---

## 5. Configure Frontend Environment

**File**: `.env.local` (in project root, NOT committed)
```bash
# Firebase (from step 1)
EXPO_PUBLIC_FIREBASE_API_KEY=your_actual_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef

# Google Sign-In (from Firebase Console > Auth > Google > Web SDK config)
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_google_client_id.apps.googleusercontent.com

# Cloudflare Workers API (after deploying workers)
EXPO_PUBLIC_API_BASE_URL=https://private-cloud-photo-sharing.your-subdomain.workers.dev/api/v1
```

---

## 6. Update App Configuration

### Fix app.json
**File**: `app.json`
```json
{
  "expo": {
    "name": "Private Cloud Photos",
    "slug": "private-cloud-photos",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "light",
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.yourname.privatecloudphotos"
    },
    "android": {
      "adaptiveIcon": {
        "backgroundColor": "#E6F4FE",
        "foregroundImage": "./assets/android-icon-foreground.png",
        "backgroundImage": "./assets/android-icon-background.png",
        "monochromeImage": "./assets/android-icon-monochrome.png"
      },
      "package": "com.yourname.privatecloudphotos",
      "predictiveBackGestureEnabled": false
    },
    "web": {
      "favicon": "./assets/favicon.png"
    },
    "plugins": [
      "expo-router",
      "expo-secure-store",
      ["expo-image-picker", { "photosPermission": "Allow access to photos" }],
      ["expo-media-library", { "photosPermission": "Allow access to media library" }]
    ]
  }
}
```

### Create eas.json
**File**: `eas.json` (in project root)
```json
{
  "cli": {
    "version": ">= 5.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

---

## 7. Deploy Cloudflare Workers

### Development Deploy
```bash
cd workers
pnpm run deploy
```
- Note the URL: `https://private-cloud-photo-sharing.your-subdomain.workers.dev`

### Production Deploy
```bash
cd workers
pnpm run deploy:prod
```
- Note the URL: `https://private-cloud-photo-sharing-prod.your-subdomain.workers.dev`

### Update Frontend API URL
After deploy, update `.env.local`:
```bash
EXPO_PUBLIC_API_BASE_URL=https://private-cloud-photo-sharing-prod.your-subdomain.workers.dev/api/v1
```

---

## 8. Connect Frontend to Workers API

The frontend currently uses Firebase SDK directly. You need to refactor services to call Workers API.

### Files to Update:

**File**: `src/services/cloudflare/apiClient.ts`
- Already exists and points to `EXPO_PUBLIC_API_BASE_URL`
- ✅ Should work once env var is set

**File**: `src/features/authentication/authService.ts`
- **Current**: Uses `firebase/auth` directly
- **Change**: Call Workers API for token verification, use Firebase SDK only for sign-in
- **Endpoints**: `POST /auth/verify`, `POST /auth/sync`

**File**: `src/features/photos/useUpload.ts`
- **Current**: May use direct Firebase storage
- **Change**: Use Workers upload flow:
  1. `POST /groups/:groupId/photos/upload-url`
  2. PUT to presigned URL
  3. `POST /groups/:groupId/photos/complete`

**File**: `src/features/photos/usePhotos.ts`
- **Current**: Firestore listeners
- **Change**: Use Workers `GET /groups/:groupId/photos` with polling or keep Firestore listeners for real-time

**File**: `src/features/albums/albumService.ts`
- **Change**: Use Workers album endpoints

**File**: `src/features/groups/groupService.ts`
- **Change**: Use Workers group/member/invitation endpoints

---

## 9. Create App Assets

**Required files** (in `assets/`):
- `icon.png` - 1024x1024 app icon
- `android-icon-foreground.png` - 432x432
- `android-icon-background.png` - 432x432
- `android-icon-monochrome.png` - 432x432
- `favicon.png` - 48x48
- `splash.png` - 1284x2778 (for iOS splash)

**Generate** with:
```bash
npx expo install expo-asset
# Or use: https://github.com/expo/expo/tree/main/packages/expo-asset
```

---

## 10. Build & Test

### Local Test
```bash
# Terminal 1: Workers
cd workers && pnpm dev

# Terminal 2: Expo
pnpm start
# Press 'a' for Android, 'i' for iOS, 'w' for web
```

### EAS Build
```bash
# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Configure project
eas build:configure

# Development build
eas build --platform android --profile development
eas build --platform ios --profile development

# Production build
eas build --platform all --profile production
```

### Test Checklist
- [ ] User registration with email/password
- [ ] User login with email/password
- [ ] Google Sign-In works
- [ ] First user creates group automatically
- [ ] Admin can invite members via email
- [ ] Invited user accepts invitation
- [ ] Photo upload works (with progress)
- [ ] Thumbnails generate and display
- [ ] Gallery shows photos (newest first)
- [ ] Album creation works
- [ ] Add/remove photos from albums
- [ ] Photo download saves to device
- [ ] Admin can delete photos
- [ ] Member management (remove, change role)
- [ ] Storage usage shows correctly (admin)
- [ ] Offline behavior (queue uploads)

---

## 11. App Store Submission

### iOS
```bash
eas submit --platform ios
```
**Requirements**:
- Apple Developer Account ($99/year)
- App Store Connect app record created
- Privacy policy URL
- App screenshots (6.5", 5.5", iPad)
- App description, keywords, category

### Android
```bash
eas submit --platform android
```
**Requirements**:
- Google Play Console account ($25 one-time)
- App signing key (EAS can manage)
- Privacy policy URL
- Screenshots (phone, 7", 10" tablet)
- Content rating questionnaire
- Target API level 34+

---

## 12. Post-Launch Monitoring

### Set Up Alerts
- **Cloudflare**: Workers errors, R2 usage
- **Firebase**: Auth errors, Firestore usage
- **Expo**: Crash reports (expo-dev-client)

### Cost Monitoring
- Monthly budget alerts at $5, $10, $20
- Check Cloudflare Dashboard → R2 → Usage
- Check Firebase Console → Usage

---

## Quick Reference: File Paths

| Task | File(s) |
|------|---------|
| Firebase config | `.env.local` (root) |
| Workers secrets | Set via `wrangler secret put` |
| Firestore rules | `firebase/firestore.rules` |
| Firestore indexes | `firebase/firestore.indexes.json` |
| App config | `app.json`, `eas.json` |
| R2 CORS | `cors.json` |
| API client | `src/services/cloudflare/apiClient.ts` |
| Auth service | `src/features/authentication/authService.ts` |
| Photo upload | `src/features/photos/useUpload.ts` |
| Photo gallery | `src/features/photos/usePhotos.ts` |
| Albums | `src/features/albums/albumService.ts` |
| Groups | `src/features/groups/groupService.ts` |
| Workers deploy | `workers/wrangler.toml` |

---

## Estimated Time

| Phase | Time |
|-------|------|
| Firebase/Cloudflare setup | 1-2 hours |
| Deploy rules & Workers | 30 min |
| Frontend API integration | 4-8 hours |
| Asset creation | 1-2 hours |
| EAS build & test | 2-4 hours |
| App store submission | 2-4 hours |
| **Total** | **1-2 weeks** |

---

## Need Help?

- **Firebase**: [firebase.google.com/docs](https://firebase.google.com/docs)
- **Cloudflare Workers**: [developers.cloudflare.com/workers](https://developers.cloudflare.com/workers)
- **Cloudflare R2**: [developers.cloudflare.com/r2](https://developers.cloudflare.com/r2)
- **Expo/EAS**: [docs.expo.dev](https://docs.expo.dev)
- **Architecture details**: See `ARCHITECTURE.md`