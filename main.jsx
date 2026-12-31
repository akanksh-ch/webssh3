import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import {
  Terminal as Prompt,
  Server,
  UserRound,
  KeyRound,
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import "./style.css";

function Brand() {
  return (
    <strong>
      <Prompt />
      WebSSH3
    </strong>
  );
}
function App() {
  const [config, setConfig] = useState(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false),
    [session, setSession] = useState(null);
  useEffect(() => {
    fetch("/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => setError("Gateway unavailable. Reload to retry."));
  }, []);
  const host = config?.host;
  function connect(e) {
    e.preventDefault();
    const { username, password } = e.currentTarget.elements;
    const name = username.value;
    const ws = new WebSocket("/ssh");
    ws.binaryType = "arraybuffer";
    setBusy(true);
    setError("");
    let connected = false;
    ws.onopen = () => {
      ws.send(JSON.stringify({ username: name, password: password.value }));
      password.value = "";
    };
    ws.onmessage = ({ data }) => {
      if (typeof data === "string") {
        const msg = JSON.parse(data);
        if (msg.error) setError(msg.error);
        if (msg.ready) {
          connected = true;
          setSession({ ws, name, queue });
          setShow(false);
        }
      } else queue.push(new Uint8Array(data));
    };
    const queue = [];
    ws.onclose = () => {
      setBusy(false);
      setSession(null);
      setError(
        (old) =>
          old ||
          (connected ? "Session ended." : "Connection failed. Try again."),
      );
    };
  }
  if (session) return <Shell {...session} {...config} />;
  return (
    <main>
      <aside>
        <Brand />
      </aside>
      <article>
        <form onSubmit={connect}>
          <small>SSH GATEWAY</small>
          <h1>Sign in</h1>
          <p>Use your SSH credentials to open a terminal.</p>
          <label>
            Server
            <span>
              <Server />
              <output>
                {host
                  ? host + ":" + config.port
                  : config
                    ? "Server not configured"
                    : "Loading…"}
              </output>
            </span>
          </label>
          <label>
            Username
            <span>
              <UserRound />
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="Enter username"
                required
                readOnly={busy}
              />
            </span>
          </label>
          <label htmlFor="password">Password</label>
          <span>
            <KeyRound />
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter password"
              required
              readOnly={busy}
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </span>
          {error && <p role="alert">{error}</p>}
          <button className="connect" disabled={busy || !host}>
            {busy ? "Connecting…" : "Connect"}
            <ArrowRight />
          </button>
          <footer>
            <LockKeyhole /> Passwords aren’t saved by WebSSH3
          </footer>
        </form>
      </article>
    </main>
  );
}

function Shell({ ws, name, host, port, queue }) {
  const el = useRef(),
    dialog = useRef(),
    terminal = useRef();
  const [size, setSize] = useState(innerWidth < 600 ? 14 : 16);
  useEffect(() => {
    const term = (terminal.current = new Terminal({
      fontSize: size,
      cursorBlink: true,
      theme: {
        background: "#17171c",
        foreground: "#fff3dd",
        cursor: "#ff9657",
      },
    }));
    const fit = new FitAddon();
    terminal.current.fit = () => fit.fit();
    term.loadAddon(fit);
    term.open(el.current);
    // Measure the terminal grid again after the web font replaces the fallback.
    const family = '"JetBrainsMono Nerd Font Mono"';
    document.fonts
      .load(size + "px " + family)
      .then(() => {
        if (!el.current) return;
        term.options.fontFamily = family + ", monospace";
        fit.fit();
      })
      .catch(() => console.warn("Using the default terminal font."));
    term.onResize(({ cols, rows }) => ws.send(JSON.stringify({ cols, rows })));
    term.onData((data) => ws.send(new TextEncoder().encode(data)));
    queue.forEach((data) => term.write(data));
    queue.length = 0;
    ws.onmessage = (e) => {
      if (typeof e.data !== "string") term.write(new Uint8Array(e.data));
    };
    const observer = new ResizeObserver(() => fit.fit());
    observer.observe(el.current);
    term.focus();
    return () => {
      observer.disconnect();
      term.dispose();
    };
  }, [ws]);
  return (
    <section>
      <header>
        <Brand />
        <code>
          {name}@{host}
        </code>
        <button
          aria-label="Session menu"
          onClick={() => dialog.current.showModal()}
        >
          <Menu />
        </button>
      </header>
      <div ref={el} className="screen" />
      <nav>
        {Object.entries({
          Esc: "\x1b",
          Tab: "\t",
          "Ctrl C": "\x03",
          "←": "\x1b[D",
          "↑": "\x1b[A",
          "↓": "\x1b[B",
          "→": "\x1b[C",
        }).map(([label, key]) => (
          <button
            key={label}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              terminal.current.input(key);
              terminal.current.focus();
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <dialog ref={dialog} onClose={() => terminal.current.focus()}>
        <button aria-label="Close" onClick={() => dialog.current.close()}>
          <X />
        </button>
        <h2>Session</h2>
        <b>● Connected</b>
        <p>
          {name}@{host}:{port}
        </p>
        <label>
          Text size · {size}px
          <input
            type="range"
            min="12"
            max="24"
            value={size}
            onChange={(e) => {
              const n = +e.target.value;
              setSize(n);
              terminal.current.options.fontSize = n;
              terminal.current.fit();
            }}
          />
        </label>
        <button
          className="connect"
          onClick={() => {
            ws.onclose = null;
            ws.close();
            location.reload();
          }}
        >
          <LogOut /> Disconnect
        </button>
      </dialog>
    </section>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
