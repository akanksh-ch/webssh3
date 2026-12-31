# Configure WebSSH3

Copy [the example](../.env.example) to `.env` in the repository root.

| Variable | Value |
| --- | --- |
| `SSH_HOST` | The SSH server's hostname or IP address as seen by the gateway. Omit the scheme and port. |
| `SSH_PORT` | SSH port, usually `22`. |
| `SSH_FINGERPRINT` | The server's SHA256 host key fingerprint. The gateway refuses to authenticate without it. |
| `ORIGIN` | The exact origin in the browser, such as `http://localhost:8080` or `https://terminal.example.net`. Include a nonstandard port. Omit the path and trailing slash. |
| `PORT` | Internal HTTP port. Leave it at the default of `8080` for the supplied container examples. |

Keep credentials out of `.env`. Sign in with a password or a private SSH key file (OpenSSH or PEM). Enter a passphrase if the key is encrypted. The SSH server must authorize the matching public key. WebSSH3 does not save credentials. Keyboard-interactive and multifactor authentication are not supported.

## Verify the host key

On the SSH server's trusted console, run this command for an Ed25519 host key:

```sh
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256
```

Copy the `SHA256:` fingerprint to `SSH_FINGERPRINT`. If SSH negotiates another key type, verify that key instead.

## Check the deployment

Open `/config`. Check the host, port, and origin. Fix any reported error, then recreate the container or restart the service. Sign in to verify SSH connectivity.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The login page says "Server not configured". | Check `SSH_HOST` in the environment file. Recreate the container or restart the Bun service after edits. |
| Connect is disabled with an origin error. | Use the exact address in `ORIGIN`. For example, `localhost` and `127.0.0.1` are different origins. |
| The page loads but `/ssh` returns 403. | Compare `ORIGIN` with the browser origin. The gateway also limits WebSocket connections. |
| SSH fails before login. | Check the address and port, then verify the host key on the server console. Investigate unexpected key changes before updating the pin. |
| The Quadlet service fails to start. | Run `journalctl --user -u webssh3.service -n 50` and check that you built the image as the same user. |
