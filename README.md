# WebSSH3

React and xterm.js connect through a Node 24 WebSocket gateway to one password-enabled SSH server. The session menu shows connection details, changes text size and disconnects. Touch devices get Esc, Tab, Ctrl-C and arrows. Refreshing ends the session.

## Rootless Podman 5 and systemd

As the unprivileged service account, create ~/.config/webssh3.env with your own values.

```ini
SSH_HOST=server.example.net
SSH_PORT=22
SSH_FINGERPRINT=SHA256:replace_me
ORIGIN=https://terminal.example.net
```

On the trusted SSH server console, run `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256` and copy the SHA256 field. Pin the key negotiated by the server. Use the exact browser origin without a trailing slash. Inside a container localhost refers to the container.

```sh
podman build -t localhost/webssh3:latest .
install -Dm644 webssh3.container ~/.config/containers/systemd/webssh3.container
systemctl --user daemon-reload
systemctl --user restart webssh3.service
systemctl --user status webssh3.service
```

For startup before login, enable lingering with `loginctl enable-linger "$USER"` if allowed. Check logs with `journalctl --user -u webssh3`.

Keep the loopback binding. Put a trusted TLS reverse proxy with WebSocket support in front of it. For example, use this Caddyfile with your domain.

```
terminal.example.net {
    reverse_proxy 127.0.0.1:8080
}
```

Restrict access to a private network or VPN and rate-limit upgrades at the proxy. The gateway receives passwords in memory and can see terminal traffic. Origin checking alone does not authenticate clients. Avoid logging message bodies. No SSH key or MFA login is implemented.

## Local checks

Run `npm ci && npm test && npm run build`. Tests use an ephemeral loopback SSH server. On an isolated machine, export the variables above with ORIGIN=http://localhost:8080 and run `npm start`. The standalone server listens on all interfaces. Use loopback HTTP only for local testing.

The login follows [web.dev sign-in guidance](https://web.dev/articles/sign-in-form-best-practices) for autocomplete, visible labels and password visibility.
