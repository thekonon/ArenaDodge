# Arena Dodge: the built game and its game server in one image.
#   docker build -t arena-dodge .
#   docker run -d -p 8080:8080 -v arena-dodge-data:/app/server-data --name arena-dodge arena-dodge
# Accounts and saved groups live in /app/server-data; keep it on a volume so they survive a new image.
# Host commands (accounts etc.) are read from stdin: run with -it and use `docker attach arena-dodge`
# (detach with Ctrl-P Ctrl-Q).

# --- Build: type-check, bundle the game (dist/) and the server (dist-server/) ---
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm run build:server

# --- Run: only the built output and the runtime dependencies ---
FROM node:24-slim
ENV NODE_ENV=production \
    PORT=8080
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
RUN mkdir -p server-data && chown node:node server-data
USER node
VOLUME ["/app/server-data"]
EXPOSE 8080
CMD ["node", "dist-server/main.js"]
