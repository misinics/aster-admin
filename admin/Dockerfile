FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma.config.ts nest-cli.json tsconfig.json tsconfig.build.json ./
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build npm run prisma:generate

COPY src ./src
RUN npm run build

ENV NODE_ENV=production
EXPOSE 8000

CMD ["node", "dist/src/main.js"]
