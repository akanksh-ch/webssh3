# Rootless Podman with Quadlet

Use Podman 5 on Linux with a systemd user session. Run these commands as the container owner.

[Configure `.env`](configuration.md) in the repository root. For remote access, [use HTTPS](https.md).

```sh
install -Dm600 .env ~/.config/webssh3.env
podman build -t localhost/webssh3:latest .
install -Dm644 webssh3.container ~/.config/containers/systemd/webssh3.container
systemctl --user daemon-reload
systemctl --user restart webssh3.service
systemctl --user status webssh3.service
curl -fsS http://127.0.0.1:8080/config
```

The [Quadlet](../webssh3.container) publishes port 8080 on loopback. Check the host and port in the response, then sign in to test SSH.

For startup before login, run `loginctl enable-linger "$USER"` if your system permits it.

After changing `.env`, reinstall the environment file and restart. After changing the source, rebuild the image and restart. After changing the Quadlet, reinstall it, reload systemd, and restart.

```sh
journalctl --user -u webssh3.service -n 50
systemctl --user stop webssh3.service
```
