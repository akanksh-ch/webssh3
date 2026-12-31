# Docker Compose

Use Docker Compose v2. The supplied [compose.yaml](../compose.yaml) builds a non-root container with a read-only filesystem and no Linux capabilities.

## Start

Copy `.env.example` to `.env` and [configure the SSH server](configuration.md).

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail 50 webssh3
```

Open [localhost:8080](http://localhost:8080). For other devices, [use HTTPS](https.md).

To change the browser port, set `WEBSSH3_PORT=9090` and `ORIGIN=http://localhost:9090` in `.env`. Keep the container port at 8080.

## SSH on the Docker host

Set `SSH_HOST=host.docker.internal`. On Linux, add a `compose.override.yaml` file:

```yaml
services:
  webssh3:
    extra_hosts:
      - "host.docker.internal:host-gateway"
```

Docker Desktop provides the hostname without this override. The SSH daemon must accept connections from the container.

## Update or stop

After source changes, run `docker compose up -d --build`. After environment changes, run `docker compose up -d --force-recreate`. Both end active sessions if the container is replaced.

Run `docker compose down` to remove the service and its network. The image and configuration remain.
