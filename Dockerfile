# ===========================================
# MULTI-STAGE DOCKERFILE - BLOG FULLSTACK
# Backend (Spring Boot) + Frontend (Angular)
# ===========================================

# ===========================================
# STAGE 1: Build Backend (Java/Spring Boot)
# ===========================================
FROM eclipse-temurin:21-jdk-alpine AS backend-builder

WORKDIR /app/backend

# Copy maven wrapper and pom
COPY store/mvnw .
COPY store/.mvn .mvn
COPY store/pom.xml .

# Make mvnw executable
RUN chmod +x mvnw

# Download dependencies (cached layer)
RUN ./mvnw dependency:go-offline -B

# Copy source code
COPY store/src src

# Build the application
RUN ./mvnw package -DskipTests -B

# Extract layers for better caching
RUN java -Djarmode=layertools -jar target/*.jar extract --destination target/extracted

# ===========================================
# STAGE 2: Build Frontend (Angular)
# ===========================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# Copy package files
COPY blog-front/package*.json ./

# Install dependencies
RUN npm ci --legacy-peer-deps

# Copy source code
COPY blog-front/ .

# Build for production (SSR)
RUN npm run build

# ===========================================
# STAGE 3: Runtime - Combined Container
# ===========================================
FROM eclipse-temurin:21-jre-alpine AS runtime

# Install nginx, supervisor, nodejs
RUN apk add --no-cache nginx supervisor nodejs npm

WORKDIR /app

# ---- Backend Setup ----
# Copy Spring Boot layers
COPY --from=backend-builder /app/backend/target/extracted/dependencies/ ./backend/
COPY --from=backend-builder /app/backend/target/extracted/spring-boot-loader/ ./backend/
COPY --from=backend-builder /app/backend/target/extracted/snapshot-dependencies/ ./backend/
COPY --from=backend-builder /app/backend/target/extracted/application/ ./backend/

# Create uploads directory
RUN mkdir -p /app/uploads && chmod 755 /app/uploads

# ---- Frontend Setup ----
# Copy Angular SSR build
COPY --from=frontend-builder /app/frontend/dist/blog-front/ ./frontend/

# ---- Nginx Configuration ----
COPY docker/nginx.conf /etc/nginx/nginx.conf

# ---- Supervisor Configuration ----
COPY docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Create log directories
RUN mkdir -p /var/log/supervisor /var/log/nginx && \
    chown -R nginx:nginx /var/log/nginx

# Expose port 80
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost/api/health || exit 1

# Start supervisor (manages nginx, backend, frontend)
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
