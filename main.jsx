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
import {
  Theme,
  Flex,
  Box,
  Text,
  Heading,
  Code,
  Button,
  IconButton,
  TextField,
  Dialog,
  Slider,
  Radio,
  Badge,
  Separator,
} from "@radix-ui/themes";
import "@radix-ui/themes/styles.css";
import "./style.css";
import { themes } from "./themes.js";

function Brand() {
  return (
    <Flex className="brand" align="center" gap="2">
      <Prompt size={34} strokeWidth={2.5} />
      <Text weight="bold" size="5">
        WebSSH3
      </Text>
    </Flex>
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
      <form onSubmit={connect}>
        <Flex direction="column" gap="5">
          <Box mb="2">
            <Heading size="8" mb="3">
              Sign in
            </Heading>
            <Flex align="center" gap="2" asChild>
              <Text color="gray" size="2">
                <Server size={16} />
                <output>
                  {host
                    ? host + ":" + config.port
                    : config
                      ? "Server not configured"
                      : "Loading…"}
                </output>
              </Text>
            </Flex>
          </Box>
          <Box>
            <Text
              as="label"
              htmlFor="username"
              size="2"
              weight="medium"
              mb="2"
              display="block"
            >
              Username
            </Text>
            <TextField.Root
              size="3"
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              placeholder="Enter username"
              required
              readOnly={busy}
            >
              <TextField.Slot>
                <UserRound size={17} />
              </TextField.Slot>
            </TextField.Root>
          </Box>
          <Box>
            <Text
              as="label"
              htmlFor="password"
              size="2"
              weight="medium"
              mb="2"
              display="block"
            >
              Password
            </Text>
            <TextField.Root
              size="3"
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter password"
              required
              readOnly={busy}
            >
              <TextField.Slot>
                <KeyRound size={17} />
              </TextField.Slot>
              <TextField.Slot side="right">
                <IconButton
                  type="button"
                  variant="ghost"
                  color="gray"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </IconButton>
              </TextField.Slot>
            </TextField.Root>
          </Box>
          {error && (
            <Text role="alert" color="red" size="2">
              {error}
            </Text>
          )}
          <Button size="3" className="connect" disabled={busy || !host}>
            {busy ? "Connecting…" : "Connect"}
            <ArrowRight size={18} />
          </Button>
          <Flex align="center" justify="center" gap="2" asChild>
            <Text size="2" color="gray">
              <LockKeyhole size={14} />
              WebSSH3 doesn’t save passwords
            </Text>
          </Flex>
        </Flex>
      </form>
    </main>
  );
}

function Shell({ ws, name, host, port, queue }) {
  const el = useRef(),
    terminal = useRef();
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("webssh3.theme");
      if (Object.hasOwn(themes, saved)) return saved;
    } catch {
      /* Storage may be disabled. */
    }
    return "Gruvbox Dark";
  });
  function chooseTheme(next) {
    terminal.current.options.theme = themes[next];
    setTheme(next);
    try {
      localStorage.setItem("webssh3.theme", next);
    } catch {
      /* Keep the session preference. */
    }
  }
  const [size, setSize] = useState(innerWidth < 600 ? 14 : 16);
  useEffect(() => {
    const term = (terminal.current = new Terminal({
      fontSize: size,
      cursorBlink: true,
      theme: themes[theme],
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
    <section style={{ backgroundColor: themes[theme].background }}>
      <header>
        <Brand />
        <Code color="gray" variant="ghost" truncate>
          {name}@{host}
        </Code>
        <Dialog.Root>
          <Dialog.Trigger>
            <IconButton
              size="3"
              variant="ghost"
              color="gray"
              highContrast
              aria-label="Session menu"
            >
              <Menu size={22} />
            </IconButton>
          </Dialog.Trigger>
          <Dialog.Content
            maxWidth="380px"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              terminal.current?.focus();
            }}
          >
            <Flex align="center" justify="between" mb="4">
              <Dialog.Title mb="0">Session</Dialog.Title>
              <Dialog.Close>
                <IconButton variant="ghost" color="gray" aria-label="Close">
                  <X size={20} />
                </IconButton>
              </Dialog.Close>
            </Flex>
            <Badge color="green" mb="2">
              Connected
            </Badge>
            <Dialog.Description size="2" color="gray" className="address">
              {name}@{host}:{port}
            </Dialog.Description>
            <Separator size="4" my="4" />
            <fieldset className="themes">
              <Text asChild weight="medium" size="2">
                <legend>Terminal theme</legend>
              </Text>
              {Object.entries(themes).map(([label, colors]) => (
                <Flex asChild align="center" gap="2" key={label}>
                  <label>
                    <Radio
                      name="theme"
                      value={label}
                      checked={theme === label}
                      onChange={() => chooseTheme(label)}
                    />
                    <Text size="2">{label}</Text>
                    <Flex
                      ml="auto"
                      gap="1"
                      aria-hidden="true"
                      className="samples"
                      style={{ background: colors.background }}
                    >
                      {[
                        "red",
                        "yellow",
                        "green",
                        "cyan",
                        "blue",
                        "magenta",
                      ].map((key) => (
                        <i key={key} style={{ background: colors[key] }} />
                      ))}
                    </Flex>
                  </label>
                </Flex>
              ))}
            </fieldset>
            <Flex justify="between" align="center" mb="3">
              <Text size="2" weight="medium">
                Text size
              </Text>
              <Code>{size}px</Code>
            </Flex>
            <Slider
              aria-label="Text size"
              min={12}
              max={24}
              value={[size]}
              onValueChange={([n]) => {
                setSize(n);
                terminal.current.options.fontSize = n;
                terminal.current.fit();
              }}
            />
            <Button
              mt="6"
              size="3"
              variant="soft"
              color="red"
              style={{ width: "100%" }}
              onClick={() => ws.close()}
            >
              <LogOut size={17} /> Disconnect
            </Button>
          </Dialog.Content>
        </Dialog.Root>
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
          <Button
            color="gray"
            variant="soft"
            highContrast
            key={label}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              terminal.current.input(key);
              terminal.current.focus();
            }}
          >
            {label}
          </Button>
        ))}
      </nav>
    </section>
  );
}
createRoot(document.querySelector("#root")).render(
  <Theme
    appearance="dark"
    accentColor="orange"
    grayColor="sand"
    radius="medium"
  >
    <App />
  </Theme>,
);
