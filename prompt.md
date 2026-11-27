# PROJECT: Private Cloud Photo Sharing Application

## 1. ROLE AND EXPECTATIONS

Act as a senior full-stack mobile engineer, software architect, Firebase specialist, Cloudflare R2 specialist and UI/UX designer.

Build a private cloud photo-sharing mobile application for five college friends.

The application should allow five authenticated members to upload, view, organise and download photographs without permanently consuming their phone storage.

Prioritise:
- Security.
- Reliability.
- Original image quality.
- Low infrastructure costs.
- Excellent mobile experience.
- Clean and maintainable code.
- Beginner-friendly project architecture.

Do not generate the entire application at once.

Develop it incrementally and test every milestone.

---

# 2. PRODUCT OVERVIEW

Build a private photo-sharing application for exactly five friends.

The application will have:

- One private group.
- Five registered members.
- One shared photo gallery.
- Multiple albums.
- Original-quality photo storage.
- Cloud-based image access.
- Individual photo downloads.

The application is not a commercial social network.

Do not implement:
- Public registration.
- Public profiles.
- Public galleries.
- Public album discovery.
- Video sharing.
- Subscription systems.
- Unnecessary social networking features.

The primary objective is to create a private digital memory space for five friends.

---

# 3. TECHNOLOGY STACK

Use the following architecture.

### Mobile Application
- React Native.
- Expo.
- TypeScript.
- Expo Router.

### Authentication
- Firebase Authentication.
- Google Sign-in.
- Email and Password.

### Database
- Cloud Firestore.

### Image Storage
- Cloudflare R2.

### Backend
- Cloudflare Workers for API endpoints and R2 operations.

### Image Processing
- Cloudflare Workers or an appropriate image-processing service.
- Generate optimised thumbnails.
- Preserve original photographs.

### UI
- React Native StyleSheet.
- Expo Image.
- React Native Reanimated where appropriate.

### Testing
- Jest.
- React Native Testing Library.
- Firebase Emulator Suite.
- Cloudflare Workers testing tools.

Avoid adding unnecessary technologies.

---

# 4. SYSTEM ARCHITECTURE

The application must use a hybrid Firebase + Cloudflare architecture.

### Firebase Responsibilities

Firebase Authentication:
- Register users.
- Login users.
- Google authentication.
- Email authentication.
- Maintain authenticated sessions.

Cloud Firestore:
- User information.
- Group information.
- Member roles.
- Album information.
- Photo metadata.
- Invitation information.
- Storage usage metadata.

### Cloudflare Responsibilities

Cloudflare R2:
- Store original photographs.
- Store compressed thumbnails.
- Store image variants if required.

Cloudflare Workers:
- Verify authenticated requests.
- Validate group membership.
- Generate presigned upload URLs.
- Generate authorised download URLs.
- Manage R2 operations.
- Handle trusted image-processing workflows.
- Coordinate photo deletion.

### Architecture Diagram

Mobile Application
       |
       |
       v
Firebase Authentication
       |
       |
       v
Firebase ID Token
       |
       |
       v
Cloudflare Workers API
       |
       |----------------------|
       |                      |
       v                      v
Cloud Firestore          Cloudflare R2
       |                      |
       |                      |
       v                      v
Photo Metadata           Original Images
Group Permissions        Thumbnails
Album Metadata

Important:
Cloudflare Workers must verify Firebase ID tokens before performing protected operations.

Never trust user-provided UID, role or group membership information.

Use a trusted backend mechanism to verify membership and permissions.

---

# 5. USER ROLES AND PERMISSIONS

There will be exactly five members initially.

Two roles:

1. ADMIN
2. MEMBER

The person who creates the group automatically becomes the admin.

The remaining four people become members after accepting invitations.

### ADMIN PERMISSIONS

Admin can:
- View all photographs.
- Upload photographs.
- Create albums.
- View albums.
- Download individual photographs.
- Delete any photograph.
- Invite members.
- Remove members.
- Manage group information.
- Delete albums.

### MEMBER PERMISSIONS

Members can:
- View photographs.
- Upload photographs.
- Create albums.
- View albums.
- Download individual photographs.

Members cannot:
- Delete photographs.
- Invite members.
- Remove members.
- Delete albums.
- Change group administration settings.

Important:
All permissions must be enforced by the backend.

Do not rely on frontend button visibility.

---

# 6. AUTHENTICATION

Implement Firebase Authentication.

Support:

### Google Authentication
- Google login.
- Google registration.
- Session persistence.
- Logout.

### Email Authentication
- Email registration.
- Email login.
- Password reset.
- Email verification.

Requirements:
- Every user has a unique Firebase UID.
- User information is stored in Firestore.
- Authenticated sessions are maintained.
- Unauthenticated users cannot access private resources.
- Only invited members can join the group.

The mobile application must obtain Firebase ID tokens and send them to the Cloudflare Workers API.

Cloudflare Workers must validate the tokens using a secure verification mechanism.

Never store privileged credentials in the mobile application.

---

# 7. GROUP MANAGEMENT

Initially, support one private group containing five members.

### Group Creation

When the first user registers:

1. Create their Firebase account.
2. Create a private group.
3. Assign ADMIN permissions.
4. Save group metadata in Firestore.
5. Open the main gallery.

### Invitations

Only the admin can invite members.

Invitation process:

1. Admin enters the friend's email.
2. Backend verifies admin permissions.
3. Backend creates an invitation.
4. Friend receives an invitation.
5. Friend authenticates using the invited email.
6. Friend accepts the invitation.
7. Backend adds the friend to the group.

Requirements:
- Invitations expire.
- Invitations are single-use.
- Duplicate invitations are prevented.
- Only invited emails can join.
- Group membership is limited to five active users.
- Only admin can revoke invitations.

Do not create public invitation links.

---

# 8. MAIN PHOTO GALLERY

Create a shared gallery where all five members can see uploaded photographs.

### Gallery Features

- Three-column image grid.
- Thumbnail-based rendering.
- Newest-first sorting.
- Oldest-first sorting.
- Upload date.
- Uploader information.
- Pagination.
- Pull-to-refresh.
- Loading skeletons.
- Empty states.
- Error handling.

The gallery must never download every original image.

Use optimised thumbnails stored in R2.

---

# 9. ALBUM MANAGEMENT

All members can create albums.

Examples:
- College Memories.
- College Trip.
- Birthday.
- Farewell.
- Festivals.

### Album Information

Store:
- Album ID.
- Album name.
- Description.
- Cover photograph.
- Creator UID.
- Creation timestamp.
- Photo count.

### Album Features

- Create albums.
- Browse albums.
- Upload photographs into albums.
- Add existing photographs to albums.
- Remove photographs from albums.
- Change album covers.
- View album photographs.

Only the admin can delete albums.

Deleting an album must not automatically delete its photographs.

A photograph can belong to multiple albums.

Use references rather than duplicating image files.

---

# 10. PHOTO UPLOAD SYSTEM

Original photographs must be stored in Cloudflare R2.

### Supported Formats

- JPEG.
- JPG.
- PNG.
- WebP.
- HEIC where supported by the processing pipeline.

### Upload Workflow

1. User selects photographs.
2. Application validates the selected files.
3. Application requests an upload URL from Cloudflare Workers.
4. Workers verifies the Firebase ID token.
5. Workers checks group membership.
6. Workers validates file type and size.
7. Workers generates a short-lived presigned upload URL.
8. Mobile application uploads the original directly to R2.
9. Application notifies the backend that the upload has completed.
10. Backend verifies the uploaded object.
11. Image processing generates the thumbnail.
12. Thumbnail is saved in R2.
13. Photo metadata is saved in Firestore.
14. Gallery is updated.

Do not mark a photograph as complete until the original file and required metadata have been verified.

### Upload Experience

Show:
- Upload progress.
- Selected image count.
- Pending uploads.
- Completed uploads.
- Failed uploads.
- Retry option.

Support multiple-photo uploads.

Prevent accidental duplicate uploads.

Handle interrupted uploads.

---

# 11. CLOUDFLARE R2 STORAGE ARCHITECTURE

Use a private R2 bucket.

Suggested bucket name:

private-friends-photos

Suggested object structure:

groups/
  group_001/
    photos/
      photo_001/
        original.jpg
        thumbnail.webp

      photo_002/
        original.jpg
        thumbnail.webp

    temporary/
      upload_001

Requirements:

- Keep the bucket private.
- Never expose R2 access keys to the mobile application.
- Never use publicly accessible object URLs for private photographs.
- Use short-lived presigned URLs for uploads and downloads.
- Validate every protected operation.
- Prevent access to photographs outside the user's group.
- Clean up temporary files.
- Implement orphaned-object cleanup.

Store only object keys and relevant metadata in Firestore.

Do not store permanent public image URLs.

---

# 12. IMAGE PROCESSING

For every original photograph, generate an optimised thumbnail.

### Original Image

- Preserve original resolution.
- Preserve original image quality.
- Store in R2.
- Never overwrite the original with a compressed version.

### Thumbnail

Suggested specifications:

- Maximum dimension: approximately 400 pixels.
- JPEG or WebP.
- Target size: approximately 30–100 KB where practical.
- Maintain aspect ratio.
- Use suitable compression.

### Processing Workflow

1. Original image uploaded to R2.
2. Backend validates the uploaded object.
3. Image-processing workflow reads the original.
4. Thumbnail is generated.
5. Thumbnail is uploaded to R2.
6. Firestore metadata is updated.
7. Photo status changes to READY.

Use an appropriate asynchronous processing strategy.

Handle processing failures and retries.

Avoid processing the same photograph multiple times.

---

# 13. PHONE STORAGE OPTIMISATION

A major requirement is minimising local phone storage consumption.

The application should be cloud-first.

Requirements:

- Never automatically save original images to the phone gallery.
- Do not automatically download original photographs.
- Load thumbnails in the gallery.
- Use controlled image caching.
- Provide cache-clearing functionality.
- Download originals only when explicitly requested.
- Avoid unnecessary local image duplication.

Important:
Image viewing can use temporary application cache.

Do not promise zero device storage consumption.

---

# 14. PHOTO VIEWER AND DOWNLOADS

When a user opens a photograph:

- Display a large image.
- Support pinch-to-zoom.
- Support swipe navigation.
- Show upload date.
- Show uploader name.
- Show image dimensions.
- Show download button.

### Downloads

All members can download individual original photographs.

Workflow:

1. User selects Download.
2. Mobile app requests an authorised download URL.
3. Workers verifies authentication and membership.
4. Workers generates a short-lived presigned GET URL.
5. Mobile application downloads the original.
6. User explicitly saves it to the device.

No bulk downloads in V1.

---

# 15. PHOTO DELETION

Only admin can delete photographs.

Deletion workflow:

1. Admin selects Delete.
2. Show confirmation dialog.
3. Explain that the image will disappear for everyone.
4. Admin confirms.
5. Backend verifies admin permissions.
6. Photo enters a deletion state.
7. Original image is deleted from R2.
8. Thumbnail is deleted from R2.
9. Metadata is deleted or marked deleted in Firestore.
10. Album references and counters are updated.

Handle partial failures and retry cleanup operations safely.

Members must never be able to delete photographs by directly calling APIs.

---

# 16. DATABASE ARCHITECTURE

Use Cloud Firestore.

Suggested structure:

users/{uid}

groups/{groupId}

groups/{groupId}/members/{uid}

groups/{groupId}/invitations/{invitationId}

groups/{groupId}/photos/{photoId}

groups/{groupId}/albums/{albumId}

groups/{groupId}/albums/{albumId}/photoRefs/{photoId}

### User Document

- uid
- displayName
- email
- photoURL
- createdAt
- lastLoginAt

### Group Document

- groupId
- groupName
- adminUid
- memberCount
- photoCount
- storageUsageBytes
- createdAt

### Photo Document

- photoId
- uploaderUid
- originalObjectKey
- thumbnailObjectKey
- originalFileName
- mimeType
- width
- height
- fileSizeBytes
- createdAt
- processingStatus

### Album Document

- albumId
- name
- description
- coverPhotoId
- createdBy
- createdAt
- updatedAt
- photoCount

### Membership Document

- uid
- role
- joinedAt
- status

Use Firestore timestamps.

Create appropriate composite indexes for gallery pagination and sorting.

Prevent users from directly modifying sensitive fields.

---

# 17. SECURITY ARCHITECTURE

Security is critical.

### Firebase Security

- Authenticated access only.
- Group membership validation.
- Protected group information.
- Admin-only operations.
- Users cannot change their own roles.
- Users cannot manipulate storage counters.
- Users cannot modify admin UID.

### Cloudflare Workers Security

Every protected request must:

1. Validate Firebase ID token.
2. Identify authenticated UID.
3. Check active group membership.
4. Verify requested permission.
5. Validate input parameters.
6. Perform the operation.
7. Return a safe response.

### R2 Security

- Private bucket.
- No public access.
- No exposed access keys.
- Short-lived presigned URLs.
- Validate object ownership and group path.
- Prevent path traversal.
- Validate content type and size.
- Restrict CORS to the required origins where applicable.

Important:
Presigned URLs remain usable until expiration, so keep expiration short and generate them only after permission checks.

Do not trust the client to provide its own role.

---

# 18. UI/UX DESIGN

Design the app as a private digital memory box.

Visual direction:

- Minimal.
- Elegant.
- Memory-focused.
- Modern.
- Image-first.
- Premium but simple.

Avoid:
- Excessive gradients.
- Complicated dashboards.
- Unnecessary social features.
- Overly decorative interfaces.

### Navigation

Bottom tabs:

1. Memories.
2. Albums.
3. Upload.
4. Settings.

### Screens

1. Splash screen.
2. Welcome screen.
3. Google login.
4. Email login.
5. Registration.
6. Main gallery.
7. Albums.
8. Album details.
9. Photo viewer.
10. Upload screen.
11. Group members.
12. Admin controls.
13. Settings.

Implement responsive layouts and appropriate loading, error and empty states.

---

# 19. ERROR HANDLING

Handle:

- No internet.
- Expired Firebase tokens.
- Invalid authentication.
- Unauthorised requests.
- Failed R2 uploads.
- Failed thumbnail generation.
- Missing R2 objects.
- Firestore errors.
- Interrupted downloads.
- Expired presigned URLs.
- Invalid invitations.
- Storage permission errors.

Use meaningful user-facing messages.

Implement retry mechanisms where appropriate.

---

# 20. PERFORMANCE

Optimise for ordinary Android devices.

Requirements:

- Paginated image gallery.
- Lazy loading.
- Thumbnail rendering.
- Efficient FlatList or equivalent grid.
- Controlled caching.
- Avoid unnecessary re-renders.
- Proper listener cleanup.
- Memory-efficient image viewing.
- Support slow mobile internet.

---

# 21. COST MANAGEMENT

This application is intended for five friends.

Keep operating costs as low as reasonably possible.

Use Cloudflare R2 for photographs and Firebase for authentication and database management.

Monitor:

- R2 storage consumption.
- R2 operation counts.
- Worker requests.
- Firestore reads and writes.
- Image-processing costs.
- Download bandwidth.

Cloudflare R2 currently offers a free allowance, but usage beyond applicable quotas is billable.

Do not promise lifetime-free or unlimited storage.

Before deployment:
- Verify current R2 pricing.
- Verify Worker pricing.
- Verify Firebase pricing.
- Verify Firebase Authentication quotas.
- Verify Cloud Firestore quotas.
- Check billing requirements.

Display approximate group storage usage in the admin settings.

---

# 22. TESTING

Write automated tests.

### Authentication
- Registration.
- Login.
- Logout.
- Password reset.
- Invalid credentials.

### Permissions
- Admin can delete.
- Member cannot delete.
- Admin can invite.
- Member cannot invite.
- Members can upload.
- Non-members cannot access images.

### Uploads
- Successful upload.
- Invalid format.
- Oversized image.
- Interrupted upload.
- Expired presigned URL.
- Failed thumbnail processing.

### Albums
- Album creation.
- Adding photos.
- Viewing albums.
- Album deletion permissions.

### Security
- Firebase Security Rules tests.
- Workers authentication tests.
- R2 access-control tests.
- Presigned URL expiry tests.
- Cross-group access tests.

Never rely exclusively on frontend tests.

---

# 23. PROJECT STRUCTURE

Suggested structure:

src/
  app/
    (auth)/
    (tabs)/
    albums/
    photos/
    settings/

  components/
    common/
    gallery/
    albums/
    upload/

  features/
    authentication/
    groups/
    photos/
    albums/
    members/

  services/
    firebase/
    cloudflare/
    authentication/
    database/
    storage/

  hooks/

  contexts/

  types/

  constants/

  utils/

  theme/

  validation/

workers/
  src/
    auth/
    middleware/
    routes/
    r2/
    image-processing/
    permissions/

firebase/
  firestore.rules
  firestore.indexes.json

tests/

Keep UI, business logic and backend logic separate.

Use TypeScript consistently.

---

# 24. DEVELOPMENT MILESTONES

PHASE 1: Project Foundation
- Expo initialisation.
- TypeScript configuration.
- Firebase configuration.
- Cloudflare configuration.
- Project structure.
- Design system.

PHASE 2: Authentication
- Google login.
- Email registration.
- Email login.
- Session management.

PHASE 3: Group Management
- Group creation.
- Admin assignment.
- Invitations.
- Membership management.

PHASE 4: Cloudflare R2 Integration
- Create private R2 bucket.
- Configure Workers.
- Implement Firebase token verification.
- Generate presigned upload URLs.
- Implement original image uploads.
- Implement authorised downloads.

PHASE 5: Image Processing
- Thumbnail generation.
- Image validation.
- Processing status.
- Failure recovery.

PHASE 6: Shared Gallery
- Gallery grid.
- Photo metadata.
- Pagination.
- Photo viewer.

PHASE 7: Albums
- Album creation.
- Album management.
- Photo references.
- Album gallery.

PHASE 8: Permissions
- Admin deletion.
- Member restrictions.
- Invitation restrictions.
- Security testing.

PHASE 9: Optimisation
- Image caching.
- Storage usage.
- Download optimisation.
- Error handling.

PHASE 10: Deployment
- Android testing.
- iOS testing.
- Production configuration.
- Final security audit.
- Application builds.

---

# 25. DEVELOPMENT RULES

Follow these instructions:

1. Inspect the existing repository before making changes.
2. Never assume files or dependencies exist.
3. Do not overwrite existing code without understanding it.
4. Explain architectural decisions.
5. Keep the code modular.
6. Never hardcode privileged credentials.
7. Never expose R2 access keys.
8. Never expose private images publicly.
9. Enforce permissions on the backend.
10. Test every milestone.
11. Report incomplete functionality honestly.
12. Avoid unnecessary dependencies.
13. Never claim something works without testing it.

If requirements are unclear, ask before making assumptions.

---

# 26. FIRST TASK

Do not immediately start coding.

First provide:

1. Complete system architecture.
2. Firebase database design.
3. Cloudflare R2 bucket architecture.
4. Cloudflare Workers API design.
5. Authentication workflow.
6. Group invitation workflow.
7. Photo upload workflow.
8. Thumbnail generation workflow.
9. Secure download workflow.
10. Photo deletion workflow.
11. Security model.
12. Cost estimation.
13. Complete folder structure.
14. Milestone-based implementation roadmap.

Explain the trade-offs of the architecture.

Wait for approval before beginning implementation.

The final objective is a secure, reliable, beautiful and affordable private cloud photo-sharing application for five college friends.