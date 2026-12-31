FROM docker.io/library/node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi && \
    npm ci --no-audit
COPY index.html main.jsx themes.js style.css ./
COPY public public
RUN npm run build && npm prune --omit=dev --offline --no-audit

FROM docker.io/library/node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/node_modules node_modules
COPY --from=build --chown=node:node /app/dist dist
COPY --chmod=644 server.mjs .
USER node
EXPOSE 8080
CMD ["node","server.mjs"]
