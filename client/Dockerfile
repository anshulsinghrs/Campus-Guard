# Multi-stage build: compile the Vite app, then serve from nginx.
FROM node:20-bookworm-slim AS build

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

COPY . ./

# Vite reads VITE_* env vars at build time. The compose file passes them
# in via build args; tweak in .env at repo root to redeploy for a new campus.
ARG VITE_API_URL=""
ARG VITE_CAMPUS_NAME="IIT Kharagpur"
ARG VITE_CAMPUS_LAT="22.3190"
ARG VITE_CAMPUS_LNG="87.3091"
ARG VITE_CAMPUS_ZOOM="15"
ARG VITE_CAMPUS_OSM_BBOX="87.28,22.30,87.34,22.34"

ENV VITE_API_URL=$VITE_API_URL \
    VITE_CAMPUS_NAME=$VITE_CAMPUS_NAME \
    VITE_CAMPUS_LAT=$VITE_CAMPUS_LAT \
    VITE_CAMPUS_LNG=$VITE_CAMPUS_LNG \
    VITE_CAMPUS_ZOOM=$VITE_CAMPUS_ZOOM \
    VITE_CAMPUS_OSM_BBOX=$VITE_CAMPUS_OSM_BBOX

RUN npm run build


FROM nginx:1.27-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
