import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import test from "node:test";
import ssh2 from "ssh2";
import WebSocket from "ws";
import { createGateway } from "./server.mjs";

const host = "127.0.0.1";
const origin = "https://test.invalid";

async function connect(t, mismatch) {
  const key = ssh2.utils.generateKeyPairSync("ed25519");
  const digest = createHash("sha256").update(
    ssh2.utils.parseKey(key.public).getPublicSSH(),
  );
  const passwords = [];
  const ssh = new ssh2.Server({ hostKeys: [key.private] }, (client) => {
    client.on("error", () => {}); // The host-key rejection ends the handshake.
    client.on("authentication", (ctx) => {
      if (ctx.method !== "password") return ctx.reject(["password"]);
      passwords.push(ctx.password);
      if (ctx.username === "tester" && ctx.password === "test-only")
        ctx.accept();
      else ctx.reject();
    });
    client.on("ready", () =>
      client.on("session", (accept) => {
        const session = accept();
        session.on("pty", (allow) => allow());
        session.on("shell", (allow) => {
          const channel = allow();
          channel.pipe(channel);
        });
      }),
    );
  });
  await new Promise((resolve) => ssh.listen(0, host, resolve));
  t.after(() => ssh.close());
  const gateway = createGateway({
    SSH_HOST: host,
    SSH_PORT: String(ssh.address().port),
    SSH_FINGERPRINT:
      "SHA256:" +
      (mismatch ? "A".repeat(43) : digest.digest("base64").replace(/=$/, "")),
    ORIGIN: origin,
  });
  gateway.listen(0, host);
  t.after(() => gateway.close());
  await once(gateway, "listening");
  const ws = new WebSocket(`ws://${host}:${gateway.address().port}/ssh`, {
    origin,
  });
  t.after(() => ws.terminate());
  await once(ws, "open");
  ws.send(JSON.stringify({ username: "tester", password: "test-only" }));
  const [status] = await once(ws, "message");
  return { ws, passwords, status: JSON.parse(status) };
}

test(
  "pinned host opens a PTY and echoes terminal bytes",
  { timeout: 5000 },
  async (t) => {
    const { ws, status } = await connect(t, false);
    assert.equal(status.ready, true);
    const bytes = Buffer.from("hello 🌍\r");
    ws.send(bytes);
    const [echo, binary] = await once(ws, "message");
    assert.equal(binary, true);
    assert.deepEqual(echo, bytes);
  },
);

test(
  "host key mismatch blocks password transmission",
  { timeout: 5000 },
  async (t) => {
    const { passwords, status } = await connect(t, true);
    assert.ok(status.error);
    assert.deepEqual(passwords, []);
  },
);
