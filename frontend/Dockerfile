# syntax=docker/dockerfile:1
FROM node:22 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
ARG BACKEND_HOST=backend
ENV BACKEND_HOST=${BACKEND_HOST}
ARG BFF_HOST=bff
ENV BFF_HOST=${BFF_HOST}
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
