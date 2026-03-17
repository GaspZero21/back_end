# ─── Stage 1: Build ───────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

# ─── Stage 2: Production ──────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Copy only what's needed
COPY --from=builder /app/node_modules ./node_modules
COPY . .

# Do NOT reference any secrets at build time
# All env vars (RESEND_API_KEY, JWT secrets, DB creds) are injected at runtime by Railway

EXPOSE 8080

CMD ["node", "src/server.js"]
