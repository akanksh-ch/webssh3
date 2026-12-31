# Configure WebSSH3

Copy [the example](../.env.example) to `.env` in the repository root. Docker, Compose and Bun can read this file. The Quadlet guide installs a copy under your home directory.

| Variable | Value |
| --- | --- |
| `SSH_HOST` | The SSH server's hostname or IP address as seen by the gateway. Omit the scheme and port. |
| `SSH_PORT` | SSH port, usually `22`. |
| `SSH_FINGERPRINT` | The server's SHA256 host key fingerprint. The gateway refuses to authenticate without it. |
| `ORIGIN` | The exact origin in the browser, such as `http://localhost:8080` or `https://terminal.example.net`. Include a nonstandard port. Omit the path and trailing slash. |
| `PORT` | Internal HTTP port. Leave it at the default of `8080` for the supplied container examples. |

Keep credentials out of this file. Each user signs in through the browser with a password or an uploaded private SSH key (OpenSSH or PEM, with an optional encryption passphrase). The server must authorize the matching public key. Neither key nor password is saved by WebSSH3. Keyboard-interactive and multifactor authentication are not supported.

## Verify the host key

On the SSH server's trusted console, print the fingerprint of the host key it offers. For Ed25519, run this command.

```sh
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256
```

Copy the field that starts with `SHA256:`. If the server negotiates another key type, verify that key instead.

## Check the deployment

Open `/config` on your gateway. Check the host, port and browser origin. If the response includes an `error`, fix the named setting and recreate the container or restart the service. The endpoint reports configuration only. Sign in to check connectivity and host key verification.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The login page says "Server not configured". | Check `SSH_HOST` in the environment file. Recreate the container or restart the Bun service after edits. |
| Connect is disabled with an origin error. | Use the exact address in `ORIGIN`. For example, `localhost` and `127.0.0.1` are different origins. |
| The page loads but `/ssh` returns 403. | Compare `ORIGIN` with the browser origin. The gateway also rejects connections when all 32 slots are in use. |
| SSH fails before login. | Check the address and port, then verify the host key on the server console. Investigate unexpected key changes before updating the pin. |
| The Quadlet service fails to start. | Run `journalctl --user -u webssh3.service -n 50` and check that you built the image as the same user. |
