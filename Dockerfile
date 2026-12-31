FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 CLASS_DATA_DIR=/app/data
COPY package*.json ./
RUN npm ci --omit=dev && mkdir -p /app/data
COPY --from=build /app/dist ./dist
COPY server.ts shared.ts app.ts store.ts ./
EXPOSE 3000
VOLUME ["/app/data"]
CMD ["npm", "start"]
