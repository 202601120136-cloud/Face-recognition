# Deploying FACE MATH AI to Railway.app

This project ships a `Dockerfile` (Node 22 + Bun build + Python 3 + OpenCV/SFace),
a `railway.json` (Dockerfile builder, healthcheck, restart policy) and a
`.dockerignore`. Railway will build the image and run `bun run start`
(`next start`), which reads Railway's injected `PORT`.

## What is included

| File | Purpose |
|------|---------|
| `Dockerfile` | Installs Python, `opencv-contrib-python-headless==5.1.0.95`, `numpy==2.4.6`, builds Next.js, runs the app. |
| `railway.json` | Tells Railway to use the Dockerfile, healthcheck `/api/health`, 1 replica, restart on failure. |
| `.dockerignore` | Keeps `node_modules`, `.next`, `data/`, `.git`, `.env` out of the image. |
| `.env.example` | Documents `FACEMATH_DB_PATH` / optional `PYTHON_BIN`. |

The ONNX models (`backend/models/*.onnx`) are committed to the repo and copied
into the image, so no download is needed at runtime.

## Deploy steps (Railway dashboard)

1. Push this repository to GitHub (or GitLab).
2. In Railway: **New Project → Deploy from GitHub repo** → choose this repo.
   Railway reads `railway.json` and builds with the `Dockerfile`
   (the first build takes several minutes because of OpenCV).
3. **Add a persistent volume** (required so registrations survive redeploys):
   - Open the service → **Volumes → New Volume** → mount path **`/data`**.
4. **Variables** (service → Variables):
   - `FACEMATH_DB_PATH = /data/facetmath.db`
   - (already the default in the image, but set it explicitly)
5. **Region** (service → Settings → Region): choose **Singapore
   (`asia-southeast1`)** — see the note below.
6. **Networking → Generate Domain**: this gives a public **HTTPS** URL such as
   `https://face-math-ai-production.up.railway.app`.
7. Open `https://<your-domain>/api/health`. You should see
   `{"ok":true,...,"status":"ready","database":{"ok":true,...}}`.
8. Open the site, register a face, then verify. Camera capture works because the
   Railway domain is HTTPS (browser `getUserMedia` requires HTTPS or localhost).

### Using the Railway CLI (alternative)

```bash
npm i -g @railway/cli
railway login
railway init            # or: railway link  (to an existing project)
railway up              # builds and deploys from the current directory
railway domain          # generate/print the public HTTPS domain
```

Then add the volume and `FACEMATH_DB_PATH` variable in the dashboard as above.

## Region note — Indian users

Railway does **not** currently offer an India (Mumbai) region. The closest
Railway region is **Singapore (`asia-southeast1`)**, which gives the lowest
latency for users in India. Select it in the service settings before first
deploy.

If **data residency inside India** is a hard requirement (for example an
Indian Railways / government deployment), Railway's Singapore region will not
satisfy it. In that case run the exact same `Dockerfile` on an India-region host:

- AWS **ap-south-1 (Mumbai)**
- Google Cloud **asia-south1 (Mumbai)**
- Azure **Central India (Pune)**
- Any Indian VPS/private cloud with Docker + an HTTPS reverse proxy

The image is self-contained, so `docker build` / `docker run -e FACEMATH_DB_PATH=/data/facetmath.db -v facetmath:/data -p 3000:3000` works on all of them.

## Private Google Sheets + Google Drive setup

The server records registrations and verifications in a private spreadsheet and
uploads photographs to private Drive folders owned by **dnyashwarinde2@gmail.com**.
No credentials or Google links are sent to the browser and no admin page exists.

1. In Google Cloud Console create an OAuth 2.0 **Web** client for the admin
   account and add the scopes
   `https://www.googleapis.com/auth/spreadsheets` and
   `https://www.googleapis.com/auth/drive`.
2. Authorise the admin account once and obtain a **refresh token** (for example
   with the Google OAuth 2.0 Playground using your own client id/secret).
3. In Railway → Variables add:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REFRESH_TOKEN`
   - optionally `GOOGLE_DRIVE_FOLDER_ID` (if omitted, a private Drive folder
     **FACE MATH AI** is created on first use).
   - The spreadsheet `1ICAahMGch-VQBdBGn3zedZncqB5pAgNe2ZYJ3jAqdVw` is used by
     default; make sure it is private and owned/shared with the admin OAuth
     account. Missing tabs **Registered Users** and **Verification History**
     (and their header rows) are created automatically on first use. Override
     with `GOOGLE_SHEETS_SPREADSHEET_ID` only if a different sheet is needed.
4. Successful records are appended to the matching sheet; photographs are stored
   in Drive under `Registrations/<User ID>/` or `Verifications/<User ID>/` using
   `UserID_YYYYMMDD-HHMMSS_<event>.jpg`. Only a private `gdrive:<fileId>`
   reference is written into the sheet.
5. If a Google request fails, the event is queued in SQLite (`google_sync_queue`)
   and retried on the next registration/verification; face registration and
   verification themselves never fail because of Google availability.

## Runtime requirements & caveats

- **Memory:** allocate **at least 1 GB RAM**. The SFace recognizer (~37 MB) is
  loaded inside a short-lived Python subprocess per request, so each call has a
  small memory/CPU spike. 1 vCPU is enough for an educational demo.
- **Single instance only:** SQLite is a single-writer database. Keep
  `numReplicas: 1` (already set). For many concurrent users, migrate the storage
  to PostgreSQL before scaling to multiple replicas.
- **Persistence:** without the `/data` volume the SQLite file is recreated on
  every redeploy and registrations are lost.
- **First request** after a deploy is slightly slower while models load.
- **Healthcheck:** `GET /api/health` returns 200 with model + database status.
- **Privacy — committed dev database:** the local file `data/facetmath.db` is
  currently tracked by git and contains real registrations. It is excluded from
  the Docker image by `.dockerignore`, but if this repository is public you should
  also untrack it before publishing:
  `git rm --cached data/facetmath.db && git commit -m "stop tracking local dev db"`.
  The deployed app creates a fresh database on the `/data` volume.

## Verify after deployment

1. `GET /api/health` → `status: "ready"`.
2. Register a face (upload or camera) → success screen shows the User ID.
3. Verify with the same face → **Identity Matched**; a different face →
   **Identity Not Verified** (name never revealed on a mismatch).
4. Restart/redeploy the service, then verify the same User ID still exists
   (confirms the `/data` volume is working).
