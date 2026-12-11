FROM node:lts-alpine AS build

# Build arguments
ARG NODE_ENV=production
ARG VITE_API_URL=http://localhost:80

ENV NODE_ENV=${NODE_ENV}
WORKDIR /usr/src/app

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# RUN npm install -g pnpm

COPY ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "package-lock.json*", "npm-shrinkwrap.json*", "./"]
RUN pnpm install 
RUN pnpm add -g serve
# --production --silent

COPY . .

# Use the build arg for VITE_API_URL
RUN echo "Build arg received: VITE_API_URL=$VITE_API_URL"

ENV VITE_API_URL=${VITE_API_URL}

RUN pnpm build

EXPOSE 3000 5000 80
# Copy and set up entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

RUN chown -R node /usr/src/app
USER node

# CMD ["pnpm", "start"]

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD [ "serve", "--listen", "tcp://0.0.0.0:80", "--single", "dist" ]

# FROM nginx:1.29.1-alpine-slim

# COPY --from=build /usr/src/app/dist /usr/share/nginx/html

# COPY nginx.conf /etc/nginx/nginx.conf
# COPY default.conf /etc/nginx/conf.d/default.conf
# COPY nginx.conf /etc/nginx/nginx.conf
