FROM docker.io/oven/bun:1.5.0-slim AS build
WORKDIR /app
COPY . .
RUN --mount=type=secret,id=bun_ca \
    if [ -f /run/secrets/bun_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/bun_ca; fi && \
    bun install --frozen-lockfile && bun run build && \
    mkdir /runtime && cp package.json bun.lock server.ts /runtime/ && \
    mv dist /runtime/ && cd /runtime && bun install --production --frozen-lockfile

FROM docker.io/oven/bun:1.5.0-slim
WORKDIR /app
COPY --from=build --chown=bun:bun /runtime/ ./
USER bun
EXPOSE 8080
CMD ["bun","server.ts"]
