import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { test, afterEach } from "bun:test";
import ssh2 from "ssh2";

import { createGateway } from "./server.ts";

const host = "127.0.0.1";
const origin = "https://test.invalid";
const keyPair = ssh2.utils.generateKeyPairSync("ed25519");
const lockedKey = ssh2.utils.generateKeyPairSync("ed25519", { cipher: "aes256-cbc", passphrase: "test-passphrase", rounds: 16 });
const allowedKeys = [keyPair.public, lockedKey.public].map((key) => {
  const parsed = ssh2.utils.parseKey(key);
  if (parsed instanceof Error || Array.isArray(parsed)) throw new Error("Invalid fixture key");
  return parsed;
});

const cleanup: Array<() => void> = [];
afterEach(() => {
  for (const close of cleanup.splice(0).reverse()) close();
});
async function fixture(mismatch = false) {
  const key = ssh2.utils.generateKeyPairSync("ed25519");
  const parsed = ssh2.utils.parseKey(key.public);
  if (parsed instanceof Error) throw parsed;
  const digest = createHash("sha256").update(parsed.getPublicSSH());
  const passwords: string[] = [];
  const resized = Promise.withResolvers<number[]>();
  const ssh = new ssh2.Server({ hostKeys: [key.private] }, (client) => {
    client.on("error", () => {}); // The host-key rejection ends the handshake.
    client.on("authentication", (ctx) => {
      if (ctx.method === "publickey") {
        const authorized = allowedKeys.find((key) => key.type === ctx.key.algo && key.getPublicSSH().equals(ctx.key.data));
        if (ctx.username !== "tester" || !authorized) return ctx.reject(["publickey", "password"]);
        if (!ctx.signature || (ctx.blob && authorized.verify(ctx.blob, ctx.signature) === true)) return ctx.accept();
        return ctx.reject(["publickey", "password"]);
      }
      if (ctx.method !== "password") return ctx.reject(["publickey", "password"]);
      passwords.push(ctx.password);
      if (ctx.username === "tester" && ctx.password === "test-only")
        ctx.accept();
      else ctx.reject();
    });
    client.on("ready", () =>
      client.on("session", (accept) => {
        const session = accept();
        session.on("window-change", (_accept, _reject, { cols, rows }) =>
          resized.resolve([cols, rows]),
        );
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
  return async function connect(credentials: string | { privateKey: string; passphrase?: string } = "test-only") {
    const ws = new WebSocket("ws://" + host + ":" + gateway.port + "/ssh", {
      headers: { Origin: origin },
    });
    ws.binaryType = "arraybuffer";
    cleanup.push(() => ws.close());
    await once(ws, "open");
    ws.send(JSON.stringify({ username: "tester", ...(typeof credentials === "string" ? { password: credentials } : credentials) }));
    const [event] = await once(ws, "message");
    return {
      ws,
      passwords,
      resized: resized.promise,
      status: JSON.parse(event.data),
    };
  };
}

test("pinned host opens a PTY and echoes terminal bytes", async () => {
  const connect = await fixture();
  const { ws, status } = await connect();
  assert.equal(status.ready, true);
  const bytes = Buffer.from("hello 🌍\r");
  ws.send(bytes);
  const [echo] = await once(ws, "message");
  assert.deepEqual(Buffer.from(echo.data), bytes);
});
test("host key mismatch blocks password transmission", async () => {
  const connect = await fixture(true);
  const { passwords, status } = await connect();
  assert.ok(status.error);
  assert.deepEqual(passwords, []);
});

test("wrong password returns a useful login error", async () => {
  const connect = await fixture();
  const { status } = await connect("incorrect");
  assert.equal(status.error, "Invalid username or password.");
  assert.equal((await connect()).status.ready, true);
});
test("PTY resize keeps columns and rows in order", async () => {
  const connect = await fixture();
  const { ws, resized } = await connect();
  ws.send(JSON.stringify({ cols: 101, rows: 37 }));
  assert.deepEqual(await resized, [101, 37]);
});
test("concurrent shells keep terminal output separate", async () => {
  const connect = await fixture();
  await Promise.all(
    Array.from({ length: 8 }, async (_, n) => {
      const { ws } = await connect();
      const text = "session " + n;
      ws.send(Buffer.from(text));
      const [echo] = await once(ws, "message");
      assert.equal(Buffer.from(echo.data).toString(), text);
    }),
  );
});
test("gateway rejects a different browser origin", async () => {
  const server = createGateway({ PORT: "0", ORIGIN: origin }, host);
  cleanup.push(() => server.stop(true));
  const res = await fetch(new URL("/ssh", server.url), {
    headers: { Origin: "https://wrong.invalid" },
  });
  assert.equal(res.status, 403);
});
test("bad configuration is visible before sign-in", async () => {
  for (const [env, setting] of [
    [{}, "SSH_HOST"],
    [{ SSH_HOST: host, SSH_PORT: "65536" }, "SSH_PORT"],
    [
      { SSH_HOST: host, SSH_FINGERPRINT: "SHA256:replace_me" },
      "SSH_FINGERPRINT",
    ],
  ] as const) {
    const server = createGateway({ PORT: "0", ...env }, host);
    cleanup.push(() => server.stop(true));
    const response = await fetch(new URL("/config", server.url));
    assert.equal(response.headers.get("cache-control"), "no-store");
    const config = (await response.json()) as { error: string };
    assert.match(config.error, new RegExp(setting));
    assert(!JSON.stringify(config).includes("replace_me"));
  }
});

test("private key opens a real authenticated PTY without password", async () => {
  const connect = await fixture();
  const { ws, status, passwords } = await connect({ privateKey: keyPair.private });
  assert.equal(status.ready, true);
  assert.deepEqual(passwords, []);
  ws.send(Buffer.from("key-authenticated"));
  const [echo] = await once(ws, "message");
  assert.equal(Buffer.from(echo.data).toString(), "key-authenticated");
});
test("encrypted private key requires correct passphrase", async () => {
  const connect = await fixture();
  assert.match((await connect({ privateKey: lockedKey.private, passphrase: "wrong" })).status.error, /key or passphrase/);
  assert.equal((await connect({ privateKey: lockedKey.private, passphrase: "test-passphrase" })).status.ready, true);
});
test("public key file and unauthorized private key are rejected", async () => {
  const connect = await fixture();
  assert.match((await connect({ privateKey: keyPair.public })).status.error, /Invalid private key/);
  const unrelated = ssh2.utils.generateKeyPairSync("ed25519");
  assert.match((await connect({ privateKey: unrelated.private })).status.error, /SSH key authentication failed/);
});
test("host key mismatch blocks key authentication", async () => {
  const connect = await fixture(true);
  const { status } = await connect({ privateKey: keyPair.private });
  assert.match(status.error, /host key/);
});
