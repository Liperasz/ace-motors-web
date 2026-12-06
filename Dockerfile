# Stage 1: install dependencies and build the Angular app
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# The API address and the "angular" client secret are written into the production environment at build time
ARG API_URL
ARG OAUTH_CLIENT_SECRET
RUN test -n "$API_URL" && test -n "$OAUTH_CLIENT_SECRET" \
      || { echo "Pass --build-arg API_URL=... and --build-arg OAUTH_CLIENT_SECRET=..."; exit 1; } \
    && printf "export const environment = {\n  production: true,\n  apiUrl: '%s',\n  clientSecret: '%s',\n};\n" \
      "$API_URL" "$OAUTH_CLIENT_SECRET" > src/environments/environment.ts
RUN npx ng build

# Stage 2: serve the static build with nginx
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ace-motors-web/browser /usr/share/nginx/html

EXPOSE 80
