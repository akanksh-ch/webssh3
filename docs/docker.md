# Docker Engine on Linux

Use Git and Docker Engine 23 or newer with BuildKit.

## Start

Copy `.env.example` to `.env` and [configure the SSH server](configuration.md). For remote access, [set up HTTPS](https.md) and set `ORIGIN` before starting.

```sh
docker build -t webssh3:local .
docker run -d --name webssh3 --restart unless-stopped \
  --env-file .env -p 127.0.0.1:8080:8080 webssh3:local
curl -fsS http://127.0.0.1:8080/config
```

Check the host and port in the response. Open `ORIGIN` and sign in to test SSH.

## SSH on the Docker host

Set `SSH_HOST=host.docker.internal` and add `--add-host=host.docker.internal:host-gateway` before the image name in the run command. The SSH daemon must accept connections from the Docker bridge.

For a separate SSH server, use a DNS name or IP address the container can reach.

To use port 9090, change the mapping to `127.0.0.1:9090:8080` and set `ORIGIN=http://localhost:9090`.

## Update or stop

Use `docker logs --tail 50 webssh3` to check logs. Use `docker stop webssh3` and `docker start webssh3` to stop and start.

After changing the source, rebuild the image. To apply a new image or environment file, stop and remove the container, then repeat the run command. This ends active sessions.

```sh
docker stop webssh3
docker rm webssh3
```

## Builds behind a TLS inspection proxy

If Bun reports a certificate trust error, obtain the trusted PEM CA bundle from your network administrator. Pass it as a BuildKit secret. It is not copied into the runtime image.

```sh
docker build --secret id=bun_ca,src=/path/to/trusted-ca.pem -t webssh3:local .
```
