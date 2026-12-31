# Docker Compose

The included [compose.yaml](../compose.yaml) builds the local Dockerfile. It runs WebSSH3 as a non-root user with a read-only filesystem and drops all Linux capabilities. Docker restarts the service unless you stop it.

## Start the stack

In the repository root, copy `.env.example` to `.env` and [configure your server](configuration.md). Use Docker Compose v2.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail 50 webssh3
```

To use a different local port, add `WEBSSH3_PORT=9090` to `.env` and change `ORIGIN` to `http://localhost:9090` before starting Compose. The container still listens on port 8080.

With the default port, visit [localhost:8080](http://localhost:8080) on the Docker host. For other devices, use [a reverse proxy](https.md).

If SSH runs on the same Linux host as Docker Engine, set `SSH_HOST=host.docker.internal` and save this as `compose.override.yaml` beside `compose.yaml`.

```yaml
services:
  webssh3:
    extra_hosts:
      - "host.docker.internal:host-gateway"
```

Docker Desktop already provides that hostname.

## Apply changes

Run `docker compose up -d --build` after changing the source. Run `docker compose up -d --force-recreate` after editing `.env`. Replacing the container ends active sessions.

Run `docker compose down` to remove the service and its network. The local image and configuration file remain on disk.
