# Run with Bun

Install [Bun](https://bun.sh/docs/installation) 1.5.0, the version pinned in this repository. Run the following commands in the repository root.

```sh
bun install --frozen-lockfile
bun test
bun run build
```

The tests use a temporary SSH server on loopback. They cover password retries, key authentication (including encrypted keys and invalid keys), host key checks, PTY resizing, Unicode, parallel sessions, browser origins and configuration errors. You can run them without SSH credentials.

The build checks the browser and server TypeScript projects separately, then runs Vite under Bun. Run `bun run typecheck` to check types without building the frontend.

## Start the gateway

Copy `.env.example` to `.env` and [configure the SSH server](configuration.md). Bun reads the file automatically. The gateway listens on all interfaces, so restrict inbound traffic before starting it.

```sh
bun run start
```

Open the address you set in `ORIGIN`. The default is `http://localhost:8080`. Use [HTTPS](https.md) for remote access.

Press Ctrl+C to stop. Rebuild after frontend edits. Restart the gateway after changing `server.ts` or `.env`.
