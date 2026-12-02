# =================================================================================================
# FLOWREACH AI - BACKEND API PRODUCTION DOCKERFILE
# Multi-stage, lean, non-root execution with Prisma and dumb-init signal handling
# Build context: repository root (docker build -f apps/api/Dockerfile .)
# =================================================================================================

# Stage 1: Build & Dependencies (also used as the one-shot `migrate` image: target=builder)
FROM node:20-alpine AS builder

WORKDIR /app

# Install system build dependencies
RUN apk add --no-cache openssl python3 make g++

# Copy root manifests, TS base config and ALL workspace package.json files so `npm ci`
# matches package-lock.json exactly
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/config/package.json ./packages/config/
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/worker/package.json ./apps/worker/
COPY apps/mobile/package.json ./apps/mobile/
COPY tests/package.json ./tests/

# Install all dependencies across workspaces
RUN npm ci

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Generate Prisma Client
RUN npm run prisma:generate --workspace=apps/api

# Compile shared and api packages
RUN npm run build:shared
RUN npm run build --workspace=apps/api

# Stage 2: Production Runner
FROM node:20-alpine AS runner

WORKDIR /app

RUN apk add --no-cache openssl dumb-init wget

ENV NODE_ENV=production
ENV PORT=3000

# Copy root package files and ALL workspace manifests
COPY package.json package-lock.json ./
COPY packages/config/package.json ./packages/config/
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/worker/package.json ./apps/worker/
COPY apps/mobile/package.json ./apps/mobile/
COPY tests/package.json ./tests/

# Install only production dependencies
RUN npm ci --omit=dev --ignore-scripts

# Copy Prisma schema and generated client from builder
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Copy built code from builder
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/api/dist ./apps/api/dist

# Set ownership to unprivileged node user
RUN chown -R node:node /app
USER node

WORKDIR /app/apps/api

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/v1/health || exit 1

ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "dist/main.js"]
