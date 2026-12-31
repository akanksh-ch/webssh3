<h1 align="center">WebSSH3</h1>

<p align="center">Open a shell on your SSH server from a phone or desktop browser.</p>

<p align="center">
  <a href="#demo">Demo</a> &nbsp; · &nbsp;
  <a href="#terminal-themes">Themes</a> &nbsp; · &nbsp;
  <a href="#on-a-phone">On a phone</a> &nbsp; · &nbsp;
  <a href="#quick-start">Quick start</a> &nbsp; · &nbsp;
  <a href="#hosting-guides">Hosting guides</a>
</p>

WebSSH3 is a self-hosted SSH client for a single server. It uses TypeScript on both sides of the connection. The React interface uses [Radix Themes](https://www.radix-ui.com/themes) for the sign-in form, session controls and mobile shortcut keys. [xterm.js](https://xtermjs.org/) runs in your browser and connects to the Bun gateway over a WebSocket.

The terminal uses [JetBrains Mono Nerd Font Mono](https://github.com/ryanoasis/nerd-fonts/releases/tag/v3.5.1) for text and shell prompt icons. WebSSH3 serves the [bundled font](public/JetBrainsMono-OFL.txt) locally, so you can use it without installing fonts on your device.

## Demo

![WebSSH3 connects with an uploaded SSH private key, runs a command, and changes the terminal theme](docs/demo.gif)

This recording uses a temporary SSH server on loopback with a verified public-key signature and a real local Bash shell. It runs `uname -sr` and `uptime -p`. You can run the [integration tests](docs/bun.md) without an SSH account.

You set the address and pin its host key when you deploy. Users sign in with their SSH username and either a password or an SSH private key file. Select **SSH key pair**, choose your private OpenSSH or PEM key (not its .pub file), and enter the key passphrase if it is encrypted. The corresponding public key must be authorized on the SSH server. Credentials are not saved. The gateway verifies the pinned server host key before authentication.

## Terminal themes

Open **Session** in the top-right corner and choose a color palette. The terminal updates immediately, including text already on screen. Your browser remembers the selection for future sessions on this site. **Gruvbox Dark** is the default.

![Terminal colors in Dracula, Catppuccin Mocha, Solarized Dark, Gruvbox Dark and Tokyo Night](docs/themes.png)

| Theme | Palette |
| --- | --- |
| [Dracula](https://github.com/dracula/dracula-theme) | Purple background with pink and green accents |
| [Catppuccin Mocha](https://github.com/catppuccin/catppuccin) | Muted pastels on dark blue |
| [Solarized Dark](https://github.com/altercation/solarized) | Deep teal with low-contrast text |
| [Gruvbox Dark](https://github.com/morhetz/gruvbox) | Warm gray with cream and gold |
| [Tokyo Night](https://github.com/folke/tokyonight.nvim) | Midnight blue with cyan and violet |

The palette sets the foreground, background, cursor, selection and 16 ANSI colors. Programs that specify their own RGB colors keep those colors.

## On a phone

| Password sign-in | Key-file sign-in | Terminal | Session menu |
| :---: | :---: | :---: | :---: |
| ![Mobile password sign-in](docs/login.png) | ![Mobile key-file sign-in](docs/key-login.png) | ![Terminal with shortcut keys](docs/terminal.png) | ![Session menu](docs/menu.png) |

Desktop key-file sign-in:

![Desktop login with SSH key pair selected](docs/desktop-key-login.png)

Tap the terminal to bring up the keyboard. The shortcut row puts <kbd>Esc</kbd>, <kbd>Tab</kbd>, <kbd>Ctrl C</kbd> and the arrow keys within reach. Open the top-right menu to check the connection, adjust the text size between 12 and 24 px or disconnect. Close the menu to return to the same shell.

Refreshing the page ends the SSH session. Start `tmux` on the server if you want to resume work after a disconnect.

## Quick start

You'll need Git, Docker and an SSH server that accepts password or public-key logins.

```sh
git clone https://github.com/akanksh-ch/webssh3.git
cd webssh3
cp .env.example .env
```

Edit `.env`. Set `SSH_HOST`, check `SSH_PORT` and paste the [verified server fingerprint](docs/configuration.md#verify-the-host-key) into `SSH_FINGERPRINT`. Keep the default origin for local use.

```sh
docker build -t webssh3:local .
docker run --rm --name webssh3 --env-file .env -p 127.0.0.1:8080:8080 webssh3:local
```

Open [localhost:8080](http://localhost:8080) on the same computer. Sign in with your SSH credentials. Press Ctrl+C in the Docker window to stop WebSSH3.

Prefer Compose? With the same `.env`, run `docker compose up -d --build` instead of the two Docker commands above.

> [!IMPORTANT]
> The gateway handles passwords, private keys, passphrases and terminal traffic. Host it on a machine you trust. For access from another device, use [HTTPS over a private network or VPN](docs/https.md).

## Hosting guides

| Where you want to run WebSSH3 | Guide |
| --- | --- |
| Linux server with Docker Engine | [Docker CLI](docs/docker.md) |
| macOS or Windows with Docker Desktop | [Docker Desktop](docs/desktop.md) |
| A Docker Compose stack | [Compose](docs/compose.md) |
| Linux with a systemd user service | [Rootless Podman and Quadlet](docs/quadlet.md) |
| A machine with Bun 1.5 | [Run without containers](docs/bun.md) |
| Behind Caddy or Nginx | [HTTPS and remote access](docs/https.md) |

[Configuration reference](docs/configuration.md) · [Troubleshooting](docs/configuration.md#troubleshooting)
