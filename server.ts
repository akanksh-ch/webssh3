import {
  Client,
  utils,
  type ClientChannel,
  type PasswordAuthMethod,
  type PublicKeyAuthMethod,
} from "ssh2";
import type { ServerWebSocket } from "bun";

type Session = {
  ssh?: Client;
  shell?: ClientChannel;
  timeout?: ReturnType<typeof setTimeout>;
};

const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy":
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

function fail(ws: ServerWebSocket<Session>, error: string) {
  if (ws.readyState !== 1) return;
  ws.send(JSON.stringify({ error }));
  ws.close();
}

export function createGateway(
  env: Record<string, string | undefined> = Bun.env,
  hostname = "0.0.0.0",
) {
  const host = env.SSH_HOST || "";
  const port = Number(env.SSH_PORT || 22);
  const pin = env.SSH_FINGERPRINT?.replace(/=$/, "");
  const origin = env.ORIGIN || "http://localhost:" + (env.PORT || 8080);
  function configurationError() {
    if (!host) return "Set SSH_HOST to your SSH server.";
    if (!Number.isInteger(port) || port < 1 || port > 65535)
      return "Set SSH_PORT to a number between 1 and 65535.";
    if (!pin || !/^SHA256:[A-Za-z0-9+/]{43}$/.test(pin))
      return "Set SSH_FINGERPRINT to the server's SHA256 host key fingerprint.";
  }
  const error = configurationError();
  return Bun.serve({
    hostname,
    port: Number(env.PORT || 8080),
    async fetch(req, server) {
      const path = new URL(req.url).pathname;
      if (path === "/ssh") {
        if (
          req.headers.get("origin") !== origin ||
          server.pendingWebSockets >= 32
        )
          return new Response(null, { status: 403, headers });
        if (server.upgrade(req, { data: {} })) return;
        return new Response(null, { status: 400, headers });
      }
      if (path === "/config")
        return Response.json({ host, port, origin, error }, { headers });
      const file = path === "/" ? "/index.html" : path;
      if (/^\/(assets\/)?[\w.-]+\.(html|css|js|woff2|txt|webp)$/.test(file)) {
        const asset = Bun.file(import.meta.dir + "/dist" + file);
        if (await asset.exists())
          return new Response(asset, {
            headers: {
              ...headers,
              "Cache-Control": file.startsWith("/assets/")
                ? "public, max-age=31536000, immutable"
                : "no-cache",
            },
          });
      }
      return new Response(null, { status: 404, headers });
    },
    websocket: {
      data: {} as Session,
      maxPayloadLength: 256 * 1024,
      backpressureLimit: 4 * 1024 * 1024,
      closeOnBackpressureLimit: true,
      idleTimeout: 60,
      sendPings: true,
      open(ws) {
        ws.data.timeout = setTimeout(
          () => fail(ws, "Connection timed out."),
          25000,
        );
      },
      close(ws) {
        clearTimeout(ws.data.timeout);
        ws.data.ssh?.destroy();
      },
      message(ws, data) {
        const { shell } = ws.data;
        if (shell) {
          if (shell.writableLength > 1024 * 1024) return ws.terminate();
          try {
            if (typeof data !== "string") {
              shell.write(data);
              return;
            }
            const { cols, rows } = JSON.parse(data);
            if (
              ![cols, rows].every(
                (n) => Number.isInteger(n) && n > 0 && n <= 4096,
              )
            )
              return ws.terminate();
            shell.setWindow(rows, cols, 0, 0);
          } catch {
            ws.terminate();
          }
          return;
        }
        if (ws.data.ssh) return ws.terminate();
        if (error) return fail(ws, error);
        if (typeof data !== "string") return fail(ws, "Invalid credentials.");
        try {
          const { username, password, privateKey, passphrase } = JSON.parse(data);
          if (typeof username !== "string" || !username || username.length > 256)
            return fail(ws, "Invalid credentials.");
          let auth: PasswordAuthMethod | PublicKeyAuthMethod;
          if (privateKey === undefined) {
            if (
              typeof password !== "string" ||
              !password ||
              password.length > 4096 ||
              passphrase !== undefined
            ) return fail(ws, "Invalid credentials.");
            auth = { type: "password", username, password };
          } else {
            if (
              password !== undefined ||
              typeof privateKey !== "string" ||
              !privateKey ||
              Buffer.byteLength(privateKey) > 64 * 1024 ||
              (passphrase !== undefined &&
                (typeof passphrase !== "string" || passphrase.length > 4096))
            ) return fail(ws, "Invalid credentials.");
            const key = utils.parseKey(privateKey, passphrase || undefined);
            if (key instanceof Error || Array.isArray(key) || !key.isPrivateKey())
              return fail(ws, "Invalid private key or passphrase.");
            auth = { type: "publickey", username, key };
          }

          const ssh = (ws.data.ssh = new Client());
          const authError = auth.type === "publickey"
            ? "SSH key authentication failed."
            : "Invalid username or password.";
          ssh.on("error", (err) =>
            fail(ws, err.level === "client-authentication"
              ? authError
              : "SSH connection failed. Check the server and host key."),
          );
          ssh.on("close", () => ws.close());
          ssh.on("ready", () =>
            ssh.shell({ term: "xterm-256color" }, (err, stream) => {
              if (err) return fail(ws, "Cannot open a terminal.");
              clearTimeout(ws.data.timeout);
              ws.data.shell = stream;
              ws.send(JSON.stringify({ ready: true }));
              stream.on("close", () => ws.close());
              stream.on("error", () => fail(ws, "Terminal disconnected."));
              stream.on("data", (chunk: Buffer) => ws.sendBinary(chunk));
            }),
          );
          ssh.connect({
            host,
            port,
            username,
            ...(auth.type === "password" ? { password: auth.password } : {}),
            authHandler: [auth],
            readyTimeout: 15000,
            keepaliveInterval: 15000,
            hostVerifier: (key: Buffer) =>
              "SHA256:" + Bun.SHA256.hash(key, "base64").replace(/=$/, "") ===
              pin,
          });
        } catch {
          fail(ws, "Invalid connection parameters.");
        }
      },
    },
  });
}
if (import.meta.main) createGateway();
