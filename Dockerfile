# The backend container only: the Hono app is compiled to JavaScript and served
# on 9090, over HTTPS when a certificate pair is mounted and named by
# TLS_CERTIFICATE_PATH and TLS_CERTIFICATE_KEY_PATH. The site itself is deployed
# separately on Vercel and reaches this container at
# https://altmgo.duckdns.org:10000.
#
# The image is built from this repository
# (`docker build -t altmgo-backend:latest .`) and loaded into k3s's containerd,
# so it is referenced by a local tag and never pulled.
#
# The Deployment reads a secret named mgo2-web-secrets with two keys:
#   DATABASE_URL  a standard postgresql:// URL (the game's Postgres)
#   JWT_SECRET    a value of this site's own, e.g. `openssl rand -hex 32`
# Create it before applying, for example:
#   kubectl -n altmgo create secret generic altmgo-secrets \
#     --from-literal=DATABASE_URL='postgresql://user:password@mgo2-postgres:5432/mgo2' \
#     --from-literal=JWT_SECRET="$(openssl rand -hex 32)"
FROM node:26-alpine AS build

WORKDIR /app

RUN npm install -g pnpm@12

# The workspace manifests first, so a source-only change does not reinstall.
# node-linker=hoisted keeps the flat node_modules layout that this image copies
# to the runtime stage.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN pnpm install --frozen-lockfile --config.node-linker=hoisted

COPY tsconfig.json ./
COPY backend backend

RUN pnpm --dir backend run build

# Keep only what the server imports at runtime.
RUN pnpm install --frozen-lockfile --prod --config.node-linker=hoisted

FROM node:26-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=9090

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/package.json ./backend/package.json

USER node

EXPOSE 9090

CMD ["node", "backend/dist/server.js"]
