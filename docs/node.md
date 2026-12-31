# Run without containers

Install Node.js 24 and npm. Open a terminal in the repository root and [configure `.env`](configuration.md).

The tests start a temporary SSH server, check that the terminal echoes Unicode and verify that a host key mismatch stops password transmission.

```sh
npm ci
npm test
npm run build
```

## Start the gateway

```sh
node --env-file=.env server.mjs
```

Visit the address you set in `ORIGIN`. The default local address is `http://localhost:8080`. Node listens on all interfaces. Restrict inbound connections with a firewall before you start it. Use [HTTPS](https.md) for remote access.

Press Ctrl+C to stop. Run `npm run build` after editing the frontend and restart Node after changing the gateway or environment file. If your service manager already exports the settings, use `npm start` instead.
