<h1 align="center">WebSSH3</h1>

<p align="center">Open a shell on your SSH server from a phone or desktop browser.</p>

<p align="center">
  <a href="#demo">Demo</a> &nbsp; · &nbsp;
  <a href="#on-a-phone">On a phone</a> &nbsp; · &nbsp;
  <a href="#deploy-with-rootless-podman">Deploy with Podman</a> &nbsp; · &nbsp;
  <a href="#troubleshooting">Troubleshooting</a>
</p>

## Demo

![WebSSH3 signs in, runs uname and uptime, then opens the session menu to adjust text size](docs/demo.gif)

This recording uses a temporary SSH server on loopback. Its test shell runs `uname -sr` and `uptime -p`. You can run the [integration tests](#local-development) without an SSH account.

WebSSH3 connects to **one server**. You set the address and pin its host key when you deploy. Users sign in with their SSH username and password. The gateway checks the host key before it sends the password to the server.

## On a phone

| Sign in | Run a command | Adjust text size |
| :---: | :---: | :---: |
| ![Mobile sign-in form](docs/login.png) | ![Terminal with shortcut keys](docs/terminal.png) | ![Session menu with text size slider](docs/menu.png) |

Tap the terminal to bring up the keyboard. The shortcut row puts <kbd>Esc</kbd>, <kbd>Tab</kbd>, <kbd>Ctrl C</kbd> and the arrow keys within reach. Open the top-right menu to check the connection, resize the text or disconnect.

Refreshing the page ends the SSH session. Start `tmux` on the server if you want to resume work after a disconnect.

## Deploy with rootless Podman

You'll need Podman 5 with Quadlet, a systemd user session and a reachable SSH server that accepts passwords. WebSSH3 doesn't support private key login or multifactor authentication.

> [!IMPORTANT]
> The Node.js gateway receives your password in memory and can read terminal traffic. Run it on a machine you trust. Keep access on a private network or VPN. Use HTTPS, rate-limit WebSocket upgrades at the proxy and keep message bodies out of logs.

### 1. Verify the server key

On the SSH server's trusted console, print the fingerprint of the host key it offers. For Ed25519, run this command.

```sh
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256
```

Copy the field that starts with `SHA256:`. If the server negotiates another key type, verify that key instead.

### 2. Configure the gateway

On the Podman host, run these commands as the user who will run WebSSH3.

```sh
git clone https://github.com/akanksh-ch/webssh3.git
cd webssh3
mkdir -p ~/.config
```

Create `~/.config/webssh3.env` and replace the example values. Leave passwords out of this file.

```ini
SSH_HOST=server.example.net
SSH_PORT=22
SSH_FINGERPRINT=SHA256:replace_me
ORIGIN=https://terminal.example.net
```

Use a host the container can reach. Inside the container, `localhost` refers to the container itself. Set `ORIGIN` to the browser's exact scheme, hostname and port. Omit the path and trailing slash.

### 3. Start the service

```sh
podman build -t localhost/webssh3:latest .
install -Dm644 webssh3.container ~/.config/containers/systemd/webssh3.container
systemctl --user daemon-reload
systemctl --user restart webssh3.service
systemctl --user status webssh3.service
curl -fsS http://127.0.0.1:8080/config
```

The last command should print your SSH host and port. It checks the gateway. Sign in to test the SSH connection.

The [Quadlet](webssh3.container) publishes port 8080 on loopback. To start the service at boot before you log in, run `loginctl enable-linger "$USER"` if your system permits it.

### 4. Serve the terminal over HTTPS

Use a reverse proxy that supports WebSockets. For Caddy on the same host, add this block to your Caddyfile with the domain you used for `ORIGIN`.

```caddyfile
terminal.example.net {
    reverse_proxy 127.0.0.1:8080
}
```

Reload Caddy and open your HTTPS address. The React page runs xterm.js in the browser. The browser opens a secure WebSocket to `/ssh`, and the gateway opens an SSH session on the configured server.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The login page says "Server not configured". | Check `SSH_HOST` in the environment file. Restart the service after edits. |
| The page loads but `/ssh` returns 403. | Compare `ORIGIN` with the browser origin. The gateway also rejects connections when all 32 slots are in use. |
| SSH fails before login. | Check the address and port, then verify the host key on the server console. Investigate unexpected key changes before updating the pin. |
| The service fails to start. | Run `journalctl --user -u webssh3.service -n 50` and check that you built the image as the same user. |

## Local development

Use Node.js 24. The tests start a temporary SSH server, check that the terminal echoes Unicode and verify that a host key mismatch stops password transmission.

```sh
npm ci
npm test
npm run build
```

The standalone server listens on all interfaces. For local testing on an isolated machine, load the environment file and override the browser origin.

```sh
ORIGIN=http://localhost:8080 node --env-file="$HOME/.config/webssh3.env" server.mjs
```

Open [localhost:8080](http://localhost:8080). The [login form](main.jsx) follows [web.dev's sign-in guidance](https://web.dev/articles/sign-in-form-best-practices) for labels, autocomplete and password visibility.
