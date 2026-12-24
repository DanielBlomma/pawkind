# The production image of the web app. Build it from the repo root (the pnpm workspace):
#   docker build -f apps/web/Dockerfile -t pawkind-web .
# Run time settings: API_URL (the address of services/api) and PORT (Cloud Run gives it; default 8080).

FROM node:24-slim AS build
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@12.29.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/design-system/package.json packages/design-system/
RUN pnpm install --frozen-lockfile --filter @pawkind/web...
COPY apps/web apps/web
COPY packages/design-system packages/design-system
# The places of a shelter: the one list of the API and the web (lib/demoTypes.ts, #3255).
COPY services/api/app/places.json services/api/app/places.json
RUN pnpm --filter @pawkind/web build

FROM node:24-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=8080
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public apps/web/public
USER node
EXPOSE 8080
CMD ["node", "apps/web/server.js"]
