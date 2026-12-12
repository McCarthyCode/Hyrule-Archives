FROM node:26 AS build
WORKDIR /src

COPY . /src

RUN npm install
RUN npm run build

FROM nginx:latest AS frontend

COPY --from=build /src/dist /usr/share/nginx/html
