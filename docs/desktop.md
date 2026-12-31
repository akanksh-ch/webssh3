# Docker Desktop on macOS and Windows

Start Docker Desktop. On Windows, select Linux containers.

```sh
git clone https://github.com/akanksh-ch/webssh3.git
cd webssh3
```

On macOS, run `cp .env.example .env`. On Windows, run:

```powershell
Copy-Item .env.example .env
notepad .env
```

[Configure the SSH host and fingerprint](configuration.md). Use `host.docker.internal` for an SSH server on the same computer.

```sh
docker build -t webssh3:local .
docker run --rm --name webssh3 --env-file .env -p 127.0.0.1:8080:8080 webssh3:local
```

Open [localhost:8080](http://localhost:8080). Press Ctrl+C to stop and remove the container.

For background operation, use [Compose](compose.md). For phone access, [use HTTPS](https.md).
