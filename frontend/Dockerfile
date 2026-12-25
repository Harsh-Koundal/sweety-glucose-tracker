FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY frontend/package.json frontend/
RUN npm ci -w frontend --include=dev
COPY frontend frontend
RUN VITE_API_BASE_URL=/api npm run build
FROM nginx:alpine
COPY frontend/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
