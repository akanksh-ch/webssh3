# Configure WebSSH3

Copy [the example](../.env.example) to `.env` in the repository root. Docker, Compose and Node.js can read this file. The Quadlet guide installs a copy under your home directory.

| Variable | Value |
| --- | --- |
| `SSH_HOST` | The SSH server's hostname or IP address as seen by the gateway. Omit the scheme and port. |
| `SSH_PORT` | SSH port, usually `22`. |
| `SSH_FINGERPRINT` | The server's SHA256 host key fingerprint. The gateway refuses to authenticate without it. |
| `ORIGIN` | The exact origin in the browser, such as `http://localhost:8080` or `https://terminal.example.net`. Include a nonstandard port. Omit the path and trailing slash. |
| `PORT` | Internal HTTP port. Leave it at the default of `8080` for the supplied container examples. |

Keep passwords out of this file. Each user signs in through the browser. The gateway supports password authentication only. It doesn't support private key login or multifactor authentication.

## Verify the host key

On the SSH server's trusted console, print the fingerprint of the host key it offers. For Ed25519, run this command.

```sh
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256
```

Copy the field that starts with `SHA256:`. If the server negotiates another key type, verify that key instead.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The login page says "Server not configured". | Check `SSH_HOST` in the environment file. Recreate the container or restart the Node.js service after edits. |
| The page loads but `/ssh` returns 403. | Compare `ORIGIN` with the browser origin. The gateway also rejects connections when all 32 slots are in use. |
| SSH fails before login. | Check the address and port, then verify the host key on the server console. Investigate unexpected key changes before updating the pin. |
| The Quadlet service fails to start. | Run `journalctl --user -u webssh3.service -n 50` and check that you built the image as the same user. |
