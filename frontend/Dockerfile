
# =============================================
# Stage 1 — Install dependencies and build
# =============================================
FROM node:22.16.0-bookworm-slim AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

# Install dependencies using the project lockfile
COPY package.json package-lock.json ./

RUN npm ci --legacy-peer-deps && \
    npm cache clean --force

# Copy frontend application
COPY . .

# Browser-accessible backend endpoint
ARG NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

# Build production application
RUN npm run build

# Remove development dependencies and build cache
RUN npm prune --omit=dev --legacy-peer-deps && \
    npm cache clean --force && \
    rm -rf .next/cache

# =============================================
# Stage 2 — Production runtime
# =============================================
FROM node:22.16.0-bookworm-slim AS runner

LABEL org.opencontainers.image.title="AnatomiQ-AI Frontend"
LABEL org.opencontainers.image.version="1.0.0"
LABEL org.opencontainers.image.source="https://github.com/Ifadha2004/AnatomiQ-AI"

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=builder --chown=node:node /app/ /app/

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s \
    --start-period=30s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "run", "start", "--", "--hostname", "0.0.0.0"]
