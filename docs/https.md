# HTTPS and remote access

For phones and other computers, use a hostname that resolves to your proxy on your private network or VPN. On a phone, `localhost` points to the phone.

> [!IMPORTANT]
> The Bun gateway receives your password or private SSH key and optional passphrase in memory and can read terminal traffic. Run it on a machine you trust. Keep access on a private network or VPN. Use HTTPS, rate-limit WebSocket upgrades at the proxy and keep message bodies out of logs.

Set `ORIGIN=https://terminal.example.net` with your own domain, then recreate the container or restart the service with the updated settings. The examples below assume the proxy runs on the host and WebSSH3 publishes to `127.0.0.1:8080`. Serve WebSSH3 at the root of its own hostname.

## Caddy

Use a reverse proxy that supports WebSockets. For Caddy on the same host, add this block to your Caddyfile with the domain you used for `ORIGIN`.

```caddyfile
terminal.example.net {
    reverse_proxy 127.0.0.1:8080
}
```

Reload Caddy and open your HTTPS address. The React page runs xterm.js in the browser. The browser opens a secure WebSocket to `/ssh`, and the gateway opens an SSH session on the configured server.

## Nginx

In an existing HTTPS server block with a trusted certificate for your hostname, add this location.

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 90s;
}
```

Check the configuration with `nginx -t` and reload Nginx. Preserve the browser's Origin header. Origin checks alone do not authenticate a client.

## Containerized proxies

If the proxy runs in a second container, put both services on the same private Docker network. In Compose, use `webssh3:8080` as the upstream address and remove the WebSSH3 `ports` mapping. Publish only the proxy's ports.

## Check the connection

Open the HTTPS address on your device. Confirm the server name, sign in and run `whoami`. If the page loads but the terminal doesn't open, check the WebSocket upgrade for `/ssh` and [compare the configured origin](configuration.md#troubleshooting).
