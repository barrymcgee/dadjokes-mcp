# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY src ./src

# Build TypeScript
RUN npm run build

# Production stage
FROM flyio/flyctl:latest AS flyctl

FROM node:20-alpine

WORKDIR /app

# Copy flyctl from official image
COPY --from=flyctl /flyctl /usr/local/bin/flyctl

# Copy package files and install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy built files from builder
COPY --from=builder /app/build ./build

# Create entrypoint script
RUN echo '#!/bin/sh' > /app/entrypoint.sh && \
    echo 'exec node /app/build/index.js' >> /app/entrypoint.sh && \
    chmod +x /app/entrypoint.sh

# Expose port for MCP HTTP server
EXPOSE 8080

# Run the MCP server wrapped with fly mcp wrap
CMD ["flyctl", "mcp", "wrap", "--mcp", "/app/entrypoint.sh", "--port", "8080"]
