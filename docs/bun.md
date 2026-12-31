# Run with Bun

Install [Bun 1.5.0](https://bun.sh/docs/installation). In the repository root:

```sh
bun install --frozen-lockfile
bun test
bun run build
```

Tests run against a temporary SSH server. No SSH account is required. The build checks both TypeScript projects and bundles the frontend. For type checks alone, run `bun run typecheck`.

## Start the gateway

Copy `.env.example` to `.env` and [configure the SSH server](configuration.md). Bun loads the file automatically.

The gateway listens on all interfaces. Restrict access before starting it.

```sh
bun run start
```

Open the address in `ORIGIN`. The default is [localhost:8080](http://localhost:8080). For remote access, [use HTTPS](https.md).

Press Ctrl+C to stop. Rebuild after frontend changes. Restart after changes to `server.ts` or `.env`.
