# ===========================================
# Frontend Dockerfile (Angular SSR)
# ===========================================
FROM node:20-alpine AS builder

WORKDIR /app

# Build argument for environment (production, local)
ARG ENVIRONMENT=production

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build based on environment
RUN if [ "$ENVIRONMENT" = "local" ]; then \
      npm run build -- --configuration=local; \
    else \
      npm run build -- --configuration=production; \
    fi

# ===========================================
# Runtime Stage
# ===========================================
FROM node:20-alpine

WORKDIR /app

# Copy built application
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev

# Expose port
EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:4000 || exit 1

# Run SSR server
CMD ["node", "dist/blog-front/server/server.mjs"]
