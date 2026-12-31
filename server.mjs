import { hash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import ssh2 from "ssh2";
import { WebSocket, WebSocketServer } from "ws";

const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".webp": "image/webp",
};

export function createGateway(env = process.env) {
  const host = env.SSH_HOST || null;
  const port = Number(env.SSH_PORT || 22);
  const origin = env.ORIGIN || "http://localhost:" + (env.PORT || 8080);
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    const path = req.url.split("?")[0];
    if (path === "/config") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ host, port }));
    }
    const file = path === "/" ? "/index.html" : path;
    const type = types[extname(file)];
    if (type && /^\/(assets\/)?[\w.-]+$/.test(file)) {
      const content = await readFile(
        new URL("./dist" + file, import.meta.url),
      ).catch(() => null);
      if (content) {
        res.setHeader(
          "Cache-Control",
          file.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "no-cache",
        );
        res.writeHead(200, { "Content-Type": type });
        return res.end(content);
      }
    }
    res.writeHead(404).end();
  });

  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 256 * 1024,
  });
  server.on("upgrade", (req, socket, head) => {
    if (
      req.url !== "/ssh" ||
      req.headers.origin !== origin ||
      sockets.clients.size >= 32
    )
      return socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    sockets.handleUpgrade(req, socket, head, (ws) => {
      bridge(ws, host, port, env.SSH_FINGERPRINT);
    });
  });
  return server;
}

function bridge(ws, host, port, pin) {
  const ssh = new ssh2.Client();
  let shell;
  let alive = true;
  const heartbeat = setInterval(() => {
    if (!alive) return ws.terminate();
    alive = false;
    ws.ping();
  }, 30000);
  const timeout = setTimeout(() => fail("Connection timed out."), 25000);
  function fail(error) {
    if (ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ error }));
    ws.close();
  }
  ws.on("pong", () => {
    alive = true;
  });
  ws.on("error", () => ws.terminate());
  ws.on("close", () => {
    clearInterval(heartbeat);
    clearTimeout(timeout);
    ssh.destroy();
  });
  ssh.on("error", (err) =>
    fail(
      err.level === "client-authentication"
        ? "Invalid username or password."
        : "SSH connection failed. Check the server and host key.",
    ),
  );
  ssh.on("close", () => ws.close());
  ssh.on("ready", () => {
    ssh.shell({ term: "xterm-256color" }, (err, stream) => {
      if (err) return fail("Cannot open a terminal.");
      clearTimeout(timeout);
      shell = stream;
      ws.send(JSON.stringify({ ready: true }));
      stream.on("close", () => ws.close());
      stream.on("error", () => fail("Terminal disconnected."));
      stream.on("data", (chunk) => {
        if (ws.bufferedAmount > 4 * 1024 * 1024) return ws.terminate();
        ws.send(chunk);
      });
    });
  });

  ws.once("message", (data, binary) => {
    if (!host || !pin) return fail("SSH host or fingerprint is missing.");
    try {
      const { username, password } = JSON.parse(data);
      if (
        binary ||
        typeof username !== "string" ||
        !username ||
        username.length > 256 ||
        typeof password !== "string" ||
        !password ||
        password.length > 4096
      )
        return fail("Invalid credentials.");
      ssh.connect({
        host,
        port,
        username,
        password,
        authHandler: ["password"],
        readyTimeout: 15000,
        keepaliveInterval: 15000,
        hostVerifier: (key) =>
          "SHA256:" + hash("sha256", key, "base64").replace(/=$/, "") ===
          pin.replace(/=$/, ""),
      });
    } catch {
      return fail("Invalid connection parameters.");
    }
    ws.on("message", (data, binary) => {
      if (!shell || shell.writableLength > 1024 * 1024) return ws.terminate();
      try {
        if (binary) return shell.write(data);
        const { cols, rows } = JSON.parse(data);
        if (
          ![cols, rows].every((n) => Number.isInteger(n) && n > 0 && n <= 4096)
        )
          return ws.terminate();
        shell.setWindow(rows, cols, 0, 0);
      } catch {
        ws.terminate();
      }
    });
  });
}

if (import.meta.main)
  createGateway().listen(Number(process.env.PORT || 8080), "0.0.0.0");
