import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { test, afterEach } from "bun:test";
import ssh2 from "ssh2";

import { createGateway } from "./server.ts";

const host = "127.0.0.1";
const origin = "https://test.invalid";

const cleanup: Array<() => void> = [];
afterEach(() => {
  for (const close of cleanup.splice(0).reverse()) close();
});
async function connect(mismatch: boolean) {
  const key = ssh2.utils.generateKeyPairSync("ed25519");
  const parsed = ssh2.utils.parseKey(key.public);
  if (parsed instanceof Error) throw parsed;
  const digest = createHash("sha256").update(parsed.getPublicSSH());
  const passwords: string[] = [];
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
  await new Promise<void>((resolve) => ssh.listen(0, host, resolve));
  cleanup.push(() => ssh.close());
  const address = ssh.address();
  assert(address && typeof address !== "string");
  const gateway = createGateway(
    {
      PORT: "0",
      SSH_HOST: host,
      SSH_PORT: String(address.port),
      SSH_FINGERPRINT:
        "SHA256:" +
        (mismatch ? "A".repeat(43) : digest.digest("base64").replace(/=$/, "")),
      ORIGIN: origin,
    },
    host,
  );
  cleanup.push(() => gateway.stop(true));
  const ws = new WebSocket("ws://" + host + ":" + gateway.port + "/ssh", {
    headers: { Origin: origin },
  });
  ws.binaryType = "arraybuffer";
  cleanup.push(() => ws.close());
  await once(ws, "open");
  ws.send(JSON.stringify({ username: "tester", password: "test-only" }));
  const [event] = await once(ws, "message");
  return { ws, passwords, status: JSON.parse(event.data) };
}

test("pinned host opens a PTY and echoes terminal bytes", async () => {
  const { ws, status } = await connect(false);
  assert.equal(status.ready, true);
  const bytes = Buffer.from("hello 🌍\r");
  ws.send(bytes);
  const [echo] = await once(ws, "message");
  assert.deepEqual(Buffer.from(echo.data), bytes);
});
test("host key mismatch blocks password transmission", async () => {
  const { passwords, status } = await connect(true);
  assert.ok(status.error);
  assert.deepEqual(passwords, []);
});
