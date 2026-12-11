FROM node:22-alpine AS builder

RUN corepack enable

WORKDIR /app

COPY .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY admin-web/package.json ./admin-web/package.json

RUN pnpm install --frozen-lockfile --filter admin-web...

COPY packages/shared ./packages/shared
COPY admin-web ./admin-web

RUN pnpm --filter @carpark/shared build && pnpm --filter admin-web build

FROM nginx:1.27-alpine

COPY --from=builder /app/admin-web/dist /usr/share/nginx/html
COPY admin-web/nginx.conf /etc/nginx/conf.d/default.conf
COPY admin-web/scripts/entrypoint.sh /entrypoint.sh

RUN chmod +x /entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/entrypoint.sh"]
