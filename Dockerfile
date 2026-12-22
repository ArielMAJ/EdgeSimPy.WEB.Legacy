FROM node:22-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

# The address of the BFF as the browser sees it. It becomes part of the built files.
ARG EXPO_PUBLIC_BFF_URL=http://localhost:5001
ENV EXPO_PUBLIC_BFF_URL=$EXPO_PUBLIC_BFF_URL EXPO_NO_TELEMETRY=1 CI=1

RUN npx expo export --platform web

FROM nginx:1.29-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 5173
