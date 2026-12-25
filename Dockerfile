# syntax=docker/dockerfile:1
FROM node:22-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY . .

# The address of the BFF as the browser sees it. It becomes part of the built files.
ARG EXPO_PUBLIC_BFF_URL=http://localhost:5001
ENV EXPO_PUBLIC_BFF_URL=$EXPO_PUBLIC_BFF_URL EXPO_NO_TELEMETRY=1 CI=1

# Compressed now, once, instead of in every request
RUN npm run build:web \
    && find dist -type f \( -name "*.js" -o -name "*.css" -o -name "*.html" -o -name "*.json" -o -name "*.ttf" \) \
      -exec gzip -9 --keep {} +


# Runs as a user that isn't root
FROM nginxinc/nginx-unprivileged:1.31-alpine-slim

# Fixes that came out after this image
USER root
RUN apk upgrade --no-cache
USER 101

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY protection.conf /etc/nginx/protection.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 5173

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --start-interval=1s \
  CMD ["wget", "-q", "--spider", "http://127.0.0.1:5173/"]
