# syntax=docker/dockerfile:1
#
# FACE MATH AI — production image for Railway.app
# Next.js 16 front-end + Python/OpenCV (YuNet + SFace) recognition engine.
#
FROM node:22-bookworm-slim

# NODE_ENV is set to production only after the build so that Bun installs the
# devDependencies (TypeScript, Tailwind, etc.) needed by `next build`.
ENV NEXT_TELEMETRY_DISABLED=1

# --- Python runtime for backend/face_engine.py -------------------------------
# opencv-contrib-python-headless provides cv2.FaceDetectorYN / cv2.FaceRecognizerSF
# without any GUI/X dependencies. libglib2.0-0 + libgomp1 are the only extra libs
# the headless wheel needs on Debian slim.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      python3 \
      python3-pip \
      ca-certificates \
      libglib2.0-0 \
      libgomp1 \
 && rm -rf /var/lib/apt/lists/*

# Pinned to the exact versions used during development/testing.
RUN pip3 install --no-cache-dir --break-system-packages \
      opencv-contrib-python-headless==5.1.0.95 \
      numpy==2.4.6

# --- Node / Bun build --------------------------------------------------------
RUN npm install -g bun@1.4.5

WORKDIR /app

# Install JS dependencies from the committed bun lockfile.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copy the application (node_modules/.next/data are excluded via .dockerignore).
COPY . .

# Build the Next.js production bundle.
RUN bun run build

# --- Runtime -----------------------------------------------------------------
ENV NODE_ENV=production
# SQLite lives on a Railway volume so registrations survive redeploys.
ENV FACEMATH_DB_PATH=/data/facetmath.db
RUN mkdir -p /data
VOLUME ["/data"]

# Next.js reads PORT (injected by Railway) and binds 0.0.0.0 by default.
EXPOSE 3000

CMD ["sh", "-c", "bun run start"]
