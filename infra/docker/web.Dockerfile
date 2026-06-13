FROM node:22-alpine AS base
WORKDIR /app
COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm install

FROM base AS build
COPY . .
RUN npm run build --workspace @momentum/shared && npm run build --workspace @momentum/web

FROM node:22-alpine
WORKDIR /app
COPY --from=build /app/apps/web/dist ./dist
RUN npm install -g serve
EXPOSE 5173
CMD ["serve", "-s", "dist", "-l", "5173"]
