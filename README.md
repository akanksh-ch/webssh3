<p align="center">
  <img src="docs/logo.svg" width="76" alt="WebSSH3 logo">
</p>

<h1 align="center">WebSSH3</h1>

<p align="center">SSH into your server from any modern browser.</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#mobile">Mobile</a> ·
  <a href="#themes">Themes</a> ·
  <a href="#deployment">Deployment</a>
</p>

<p align="center">
  <img src="docs/demo.gif" width="850" alt="SSH key sign-in, live terminal and theme switching">
</p>

- Self-hosted SSH gateway for one configured server.
- Password or private key file login, including encrypted keys.
- Responsive terminal with touch shortcuts, adjustable text size, and five themes.
- Host key verification. No saved credentials.

## Quick start

With Git and Docker Compose installed:

```sh
git clone https://github.com/akanksh-ch/webssh3.git
cd webssh3
cp .env.example .env
```

Set `SSH_HOST` and the [server's verified fingerprint](docs/configuration.md#verify-the-host-key) in `.env`. Then run:

```sh
docker compose up -d --build
```

Open [localhost:8080](http://localhost:8080). Sign in with your SSH credentials.

> [!IMPORTANT]
> Run the gateway on a trusted machine. It handles SSH credentials and terminal traffic. For remote access, [use HTTPS over a private network or VPN](docs/https.md).

## Mobile

<table>
  <tr>
    <td align="center"><img src="docs/key-login.png" width="210" alt="Key file login"><br>Key file login</td>
    <td align="center"><img src="docs/terminal.png" width="210" alt="Mobile shell"><br>Terminal</td>
    <td align="center"><img src="docs/menu.png" width="210" alt="Session settings"><br>Session settings</td>
  </tr>
</table>

Use your private key file, not the `.pub` file. Start `tmux` on the server to keep work running across disconnects.

## Themes

![Five terminal themes](docs/themes.png)

[Dracula](https://github.com/dracula/dracula-theme) · [Catppuccin](https://github.com/catppuccin/catppuccin) · [Solarized](https://ethanschoonover.com/solarized/) · [Gruvbox](https://github.com/morhetz/gruvbox) · [Tokyo Night](https://github.com/folke/tokyonight.nvim)

## Deployment

| Environment | Guide |
| --- | --- |
| Docker Compose | [Compose](docs/compose.md) |
| Docker Engine | [Docker CLI](docs/docker.md) |
| macOS or Windows | [Docker Desktop](docs/desktop.md) |
| Rootless Podman | [Quadlet](docs/quadlet.md) |
| Without containers | [Bun](docs/bun.md) |
| Remote access | [Caddy / Nginx](docs/https.md) |

[Configuration and troubleshooting](docs/configuration.md)

## Stack

[xterm.js](https://xtermjs.org/) · [ssh2](https://github.com/mscdex/ssh2) · [Bun](https://bun.sh/) · [React](https://react.dev/) · [Radix Themes](https://www.radix-ui.com/themes) · [JetBrains Mono Nerd Font](public/JetBrainsMono-OFL.txt)
