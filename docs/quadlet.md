# Rootless Podman with Quadlet

Use this setup on Linux with Podman 5 and a systemd user session. Run the commands as the account that will own the container. Podman builds the same [Dockerfile](../Dockerfile) as Docker.

Start in the repository root. [Configure `.env`](configuration.md) and set `ORIGIN` to your browser address. If you're connecting from another device, set up [HTTPS](https.md).

```sh
install -Dm600 .env ~/.config/webssh3.env
podman build -t localhost/webssh3:latest .
install -Dm644 webssh3.container ~/.config/containers/systemd/webssh3.container
systemctl --user daemon-reload
systemctl --user restart webssh3.service
systemctl --user status webssh3.service
curl -fsS http://127.0.0.1:8080/config
```

The last command should print your SSH host and port. It checks the gateway. Sign in to test the SSH connection.

The [Quadlet](../webssh3.container) publishes port 8080 on loopback. To start the service at boot before you log in, run `loginctl enable-linger "$USER"` if your system permits it.

After a configuration change, repeat the environment file installation and restart the service. After a source update, rebuild the image and restart the service. If you change the Quadlet, reinstall it and run `systemctl --user daemon-reload` before restarting.

```sh
journalctl --user -u webssh3.service -n 50
systemctl --user stop webssh3.service
```
