import {
  type ReactNode,
  type ComponentProps,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
} from "react";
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
import "@radix-ui/themes/tokens/colors/sand.css";
import "@radix-ui/themes/tokens/colors/orange.css";
import "@radix-ui/themes/tokens/colors/red.css";
import "@radix-ui/themes/tokens/colors/green.css";
import "@radix-ui/themes/tokens/base.css";
import "@radix-ui/themes/components.css";
import "@radix-ui/themes/utilities.css";
import "./style.css";
import { themes } from "./themes.ts";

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

type Config = {
  host: string;
  port: number;
  origin: string;
  error?: string;
};
type Session = { ws: WebSocket; name: string; queue: Uint8Array[] };
type Credentials =
  | { username: string; password: string }
  | { username: string; privateKey: string; passphrase: string };
type ThemeName = keyof typeof themes;
const authMethods = { password: "Password", key: "SSH key pair" } as const;
type AuthMethod = keyof typeof authMethods;

function CredentialField({
  name,
  label,
  icon,
  children,
  ...input
}: ComponentProps<typeof TextField.Root> & {
  name: string;
  label: string;
  icon: ReactNode;
}) {
  return (
    <Box>
      <Text
        as="label"
        htmlFor={name}
        size="2"
        weight="medium"
        mb="2"
        style={{ display: "block" }}
      >
        {label}
      </Text>
      <TextField.Root
        size="3"
        id={name}
        name={name}
        placeholder={"Enter " + name}
        required
        {...input}
      >
        <TextField.Slot>{icon}</TextField.Slot>
        {children}
      </TextField.Root>
    </Box>
  );
}

function App() {
  const [config, setConfig] = useState<Config>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false),
    [method, setMethod] = useState<AuthMethod>("password"),
    [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    fetch("/config", { signal: AbortSignal.timeout(10000) })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setConfig)
      .catch(() => setError("Gateway unavailable. Reload to retry."));
  }, []);
  const host = config?.host;
  const setupError =
    config?.error ??
    (config && config.origin !== location.origin
      ? "This address does not match ORIGIN. Check the gateway configuration."
      : undefined);
  async function connect(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || setupError || !host) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("username") ?? "");
    setBusy(true);
    setError("");
    let credentials: Credentials | undefined;
    try {
      if (method === "key") {
        const file = data.get("privateKey");
        if (!(file instanceof File) || !file.size || file.size > 64 * 1024)
          throw new Error("Select an SSH private key (up to 64 KB).");
        credentials = {
          username: name,
          privateKey: await file.text(),
          passphrase: String(data.get("passphrase") ?? ""),
        };
      } else {
        credentials = { username: name, password: String(data.get("password") ?? "") };
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read the private key.",
      );
      setBusy(false);
      return;
    }
    const ws = new WebSocket("/ssh");
    ws.binaryType = "arraybuffer";
    const queue: Uint8Array[] = [];
    let closeMessage = "Connection failed. Try again.";
    ws.onopen = () => {
      ws.onopen = null;
      ws.send(JSON.stringify(credentials));
      credentials = undefined;
      for (const field of ["password", "privateKey", "passphrase"]) {
        const input = form.elements.namedItem(field) as HTMLInputElement | null;
        if (input) input.value = "";
      }
    };
    ws.onmessage = ({ data }) => {
      // Preserve initial SSH output until React mounts the terminal.
      if (typeof data !== "string") return queue.push(new Uint8Array(data));
      const msg = JSON.parse(data);
      if (msg.error) closeMessage = msg.error;
      if (msg.ready) {
        closeMessage = "Session ended.";
        setSession({ ws, name, queue });
      }
    };
    ws.onclose = () => {
      credentials = undefined;
      setBusy(false);
      setShow(false);
      setSession(null);
      setError(closeMessage);
    };
  }
  if (session && config) return <Shell {...session} {...config} />;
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
          <CredentialField
            name="username"
            label="Username"
            icon={<UserRound size={17} />}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            readOnly={busy}
          />
          <fieldset className="auth-method" disabled={busy}>
            <Text asChild weight="medium" size="2">
              <legend>Authentication</legend>
            </Text>
            <Flex gap="4">
              {(Object.keys(authMethods) as AuthMethod[]).map((value) => (
                <Flex asChild align="center" gap="2" key={value}>
                  <label>
                    <Radio
                      name="auth"
                      value={value}
                      checked={method === value}
                      onChange={() => setMethod(value)}
                    />
                    <Text size="2">{authMethods[value]}</Text>
                  </label>
                </Flex>
              ))}
            </Flex>
          </fieldset>
          {method === "password" ? (
            <CredentialField
              name="password"
              label="Password"
              icon={<KeyRound size={17} />}
              type={show ? "text" : "password"}
              autoComplete="current-password"
              readOnly={busy}
            >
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
            </CredentialField>
          ) : (
            <>
              <Box>
                <Text
                  as="label"
                  htmlFor="privateKey"
                  size="2"
                  weight="medium"
                  mb="2"
                  style={{ display: "block" }}
                >
                  Private key file
                </Text>
                <input
                  className="key-file"
                  id="privateKey"
                  name="privateKey"
                  type="file"
                  required
                  disabled={busy}
                />
                <Text as="div" size="1" color="gray" mt="2">
                  Choose your private OpenSSH or PEM key, not the .pub file.
                </Text>
              </Box>
              <CredentialField
                name="passphrase"
                label="Key passphrase (optional)"
                icon={<KeyRound size={17} />}
                type="password"
                required={false}
                autoComplete="off"
                readOnly={busy}
              />
            </>
          )}
          {(setupError || error) && (
            <Text role="alert" color="red" size="2">
              {setupError || error}
            </Text>
          )}
          <Button
            size="3"
            className="connect"
            disabled={busy || !host || !!setupError}
          >
            {busy ? "Connecting…" : "Connect"}
            <ArrowRight size={18} />
          </Button>
          <Flex align="center" justify="center" gap="2" asChild>
            <Text size="2" color="gray">
              <LockKeyhole size={14} />
              WebSSH3 doesn’t save credentials
            </Text>
          </Flex>
        </Flex>
      </form>
    </main>
  );
}

const swatches = ["red", "yellow", "green", "cyan", "blue", "magenta"] as const;

function Shell({ ws, name, host, port, queue }: Session & Config) {
  const el = useRef<HTMLDivElement>(null),
    terminal = useRef<Terminal | null>(null);
  const [theme, setTheme] = useState<ThemeName>(() => {
    try {
      const saved = localStorage.getItem("webssh3.theme");
      if (saved && Object.hasOwn(themes, saved)) return saved as ThemeName;
    } catch {
      /* Storage may be disabled. */
    }
    return "Gruvbox Dark";
  });
  function chooseTheme(next: ThemeName) {
    terminal.current!.options.theme = themes[next];
    setTheme(next);
    try {
      localStorage.setItem("webssh3.theme", next);
    } catch {
      /* Keep the session preference. */
    }
  }
  const [fit] = useState(() => new FitAddon());
  const [size, setSize] = useState(innerWidth < 600 ? 14 : 16);
  useEffect(() => {
    const term = new Terminal({
      fontSize: size,
      cursorBlink: true,
      theme: themes[theme],
    });
    terminal.current = term;

    term.loadAddon(fit);
    term.open(el.current!);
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
    const encoder = new TextEncoder();
    term.onData((data) => {
      // A paste can exceed the gateway's per-message limit, even for one line.
      const bytes = encoder.encode(data);
      const chunk = 64 * 1024;
      for (let i = 0; i < bytes.length; i += chunk) {
        ws.send(bytes.subarray(i, i + chunk));
      }
    });
    queue.forEach((data) => term.write(data));
    queue.length = 0;
    ws.onmessage = ({ data }) => {
      if (data instanceof ArrayBuffer) term.write(new Uint8Array(data));
    };
    const observer = new ResizeObserver(() => fit.fit());
    observer.observe(el.current!);
    term.focus();
    return () => {
      observer.disconnect();
      term.dispose();
    };
  }, [ws, fit]);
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
              {(Object.keys(themes) as ThemeName[]).map((label) => (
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
                      style={{ background: themes[label].background }}
                    >
                      {swatches.map((key) => (
                        <i
                          key={key}
                          style={{ background: themes[label][key] }}
                        />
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
                terminal.current!.options.fontSize = n;
                fit.fit();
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
              terminal.current!.input(key);
              terminal.current!.focus();
            }}
          >
            {label}
          </Button>
        ))}
      </nav>
    </section>
  );
}
createRoot(document.getElementById("root")!).render(
  <Theme
    appearance="dark"
    accentColor="orange"
    grayColor="sand"
    radius="medium"
  >
    <App />
  </Theme>,
);
