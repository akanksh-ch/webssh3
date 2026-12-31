# Docker Desktop on macOS and Windows

Start Docker Desktop. On Windows, select Linux containers. Open Terminal on macOS or PowerShell on Windows.

```sh
git clone https://github.com/akanksh-ch/webssh3.git
cd webssh3
```

On macOS, run `cp .env.example .env` and open the file in a text editor. On Windows, use PowerShell.

```powershell
Copy-Item .env.example .env
notepad .env
```

[Set the SSH host and fingerprint](configuration.md). Use `host.docker.internal` if the SSH server runs on this Mac or PC. Docker Desktop resolves that name to the host. For a separate server, use its network address.

Run these commands on either platform.

```sh
docker build -t webssh3:local .
docker run --rm --name webssh3 --env-file .env -p 127.0.0.1:8080:8080 webssh3:local
```

Open [localhost:8080](http://localhost:8080). Keep the terminal window open while you use WebSSH3. Press Ctrl+C to stop and remove the container.

For background operation, use [Compose](compose.md). For phone access, follow the [HTTPS guide](https.md).
