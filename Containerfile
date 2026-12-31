FROM docker.io/library/node:24-bookworm AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html main.jsx style.css ./
COPY public public
RUN npm run build && npm prune --omit=dev

FROM docker.io/library/node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/dist dist
COPY server.mjs .
USER node
CMD ["node","server.mjs"]
