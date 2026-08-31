# Multi-stage production Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies
COPY package*.json ./
RUN npm ci || npm install --omit=dev

# Final production stage
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 riwiapp

# Copy dependencies and application source
COPY --from=builder /app/node_modules ./node_modules
COPY package.json ./
COPY docs ./docs
COPY src ./src
COPY public ./public
COPY n8n ./n8n

RUN chown -R riwiapp:nodejs /app

USER riwiapp

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

CMD ["node", "src/server.js"]
