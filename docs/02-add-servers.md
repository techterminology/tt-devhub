# 2. Connect more servers (agents)

Each extra server runs the **agent**: the same `server.js` in agent mode, under pm2 as `tt-devhub`.

- The agent connects **out** to the hub over HTTPS, so the server needs no open port, no VPN and no firewall change.
- Its Claude Code sessions, files, apps and processes then appear in the portal.

## Before you start (on the target server)

- A normal (non-root) Linux user that will run Claude Code there.
- Node.js 18+ and pm2 installed for that user.
- Claude Code CLI installed and signed in as that user (`claude`, then `/login`).

  Each server signs in on its own. **Never copy `~/.claude` credentials from one server to another.**

## Option A: one-line install (recommended)

1. In the portal, open **Servers**, click **Add server** and give it a name (e.g. `api-prod`). The portal shows a one-line command with a fresh token.
2. SSH into the target server as the Claude user and paste the command:
   ```bash
   curl -fsSL https://<hub>/agent/install.sh | bash -s -- --name api-prod --token <token-from-portal>
   ```
3. Within about 20 seconds, the server shows **connected** in the Servers page.

![Add server panel: name the server and copy the one-line command](img/server-add.webp)
*Add server panel: name the server and copy the one-line command*

When the agent is running, its card turns **online**:

![Servers: every connected server with sessions, live jobs and agent version](img/servers.webp)
*Servers: every connected server with sessions, live jobs and agent version*

The installer does the following:

- Downloads the agent into `~/tt-devhub`. The download is allowed only with that server's token.
- Writes a `chmod 600` `.env` with its own random password, the token, `SERVER_NAME` and `HUB_URL`.
- Starts the agent with `pm2 --no-treekill`.

## Option B: install over SSH from the portal

In **Servers**, choose **Add server**, then the **SSH login** tab. Enter the host, port and user, and then a password or a private key.

- The hub connects once, runs the same installer and shows the live log.
- The SSH password or key is used only for that one connection. It is **not stored**, and it is not written to the audit log.

## Updating agents

Nothing to do. When the hub's `server.js` changes, every agent notices the new version and updates itself at the next poll.

## Removing a server

On the server, run:

```bash
pm2 delete tt-devhub && pm2 save
```

Then go to **Servers**, open that server and choose **Remove**. Removing it there also revokes its token.

## Rules

- Do not install an agent on the hub machine itself. The hub already serves its own sessions as `SERVER_NAME`.
- Use one token per server, and treat it like a password (see [06-security.md](06-security.md)).
- If a server is compromised, remove it in the portal first. That makes its token useless right away.
