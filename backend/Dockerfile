FROM node:22-bookworm-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN npm ci

COPY backend backend
RUN DATABASE_URL="postgresql://build:build@localhost:5432/i_lost?schema=public" npm run db:generate --workspace=backend
RUN npm run build:backend

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN npm ci --omit=dev --workspace=backend --include-workspace-root=false

COPY --from=build /app/backend/dist backend/dist
WORKDIR /app/backend
RUN mkdir -p uploads
EXPOSE 3000
CMD ["node", "dist/main.js"]
