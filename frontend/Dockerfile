FROM node:26 AS build
WORKDIR /src

# vite.config.js uses publicDir '../images', which lives outside this build context.
COPY --from=images . /images
COPY . /src

RUN npm install

ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM nginx:latest AS frontend

# SPA fallback so client routes like /games and /auth/callback load index.html.
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html
