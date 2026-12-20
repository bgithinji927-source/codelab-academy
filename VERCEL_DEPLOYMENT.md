# Codelab Academy on Vercel

## Vercel settings

Use the repository root as the Root Directory:

```text
Root Directory: .
Framework Preset: Vite
Install Command: npm ci
Build Command: npm run build
Output Directory: dist
```

The repository includes `api/index.js` for the Express API and `vercel.json` for `/api/*` routing and the Vite SPA fallback.

## Environment variables

Add these in the Vercel Production environment:

```text
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<long-random-secret>
SESSION_SECRET=<long-random-secret>
```

Add the AI provider variables used by the chosen provider, and the Cloudinary variables when using Cloudinary video storage:

```text
CLOUDINARY_URL=cloudinary://...
# or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
CLOUDINARY_VIDEO_FOLDER=codelab-academy/videos
```

Review the source files for any provider-specific variables used by `server/lib/aiProvider.js` before deploying.

## Storage and serverless notes

MongoDB Atlas is required in production. MongoDB GridFS works for small-to-moderate requests, but Vercel functions have request-duration and request-body limits. Cloudinary or direct-to-object-storage uploads are recommended for larger videos.

Vercel's filesystem is read-only except for temporary files under `/tmp`; do not use local disk as permanent storage. The server now exports the Express app through `api/index.js`, while `index.js` remains the local/Railway HTTP startup entry point.

After deployment, test:

```text
https://YOUR-DOMAIN.vercel.app/api/health
```

The response should identify the CodeLab Academy backend and report MongoDB's connection state.
