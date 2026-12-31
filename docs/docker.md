# Docker Engine on Linux

Clone the repository and run the commands in its root directory. Docker builds the frontend and installs the Node.js runtime. Use Git and Docker Engine 23 or newer with BuildKit enabled.

## Start a persistent container

Copy `.env.example` to `.env` and [configure the SSH server](configuration.md). For access beyond this computer, configure [an HTTPS proxy](https.md) and set the browser origin before starting the container.

```sh
docker build -t webssh3:local .
docker run -d --name webssh3 --restart unless-stopped \
  --env-file .env -p 127.0.0.1:8080:8080 webssh3:local
curl -fsS http://127.0.0.1:8080/config
```

The response shows the configured host and port. Open the browser address in `ORIGIN` and sign in to check SSH access.

## Reach the Docker host

For a separate server, use a DNS name or IP address that the container can reach. If SSH runs on the Docker host itself, set `SSH_HOST=host.docker.internal` and add `--add-host=host.docker.internal:host-gateway` before the image name in the run command. The SSH daemon must accept connections from the Docker bridge. A daemon bound only to host loopback won't accept them.

To use another browser port, change the mapping to `127.0.0.1:9090:8080` and set `ORIGIN=http://localhost:9090`. Leave the internal port at 8080.

## Update or stop

Check activity with `docker logs --tail 50 webssh3`. Run `docker stop webssh3` to stop it and `docker start webssh3` to resume service.

After a source update, rebuild the image. To apply a new image or changed environment file, stop and remove the old container with `docker stop webssh3` and `docker rm webssh3`. Repeat the run command. This ends active sessions.

## Builds behind a TLS inspection proxy

If npm reports `SELF_SIGNED_CERT_IN_CHAIN`, ask your network administrator for the trusted CA bundle in PEM format. Pass its path to Docker BuildKit for the install step. Docker omits the certificate file from the runtime image.

```sh
docker build --secret id=npm_ca,src=/path/to/trusted-ca.pem -t webssh3:local .
```
