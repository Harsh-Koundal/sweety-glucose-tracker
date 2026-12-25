FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/
RUN npm ci -w backend --omit=dev
COPY backend backend
WORKDIR /app/backend
RUN npx prisma generate
USER node
CMD ["sh","-c","../node_modules/.bin/prisma migrate deploy && exec node src/server.js"]
