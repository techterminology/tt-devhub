# TT DevHub

TT DevHub is a private web portal for a development team to use **Claude Code on all company servers from one browser tab or phone**:

- chat, files and images, and voice (Gujarati, Hindi and English)
- approvals before risky actions, plus roles and project access
- team usage, a daily AI digest and a prompt coach
- Claude account pooling with auto-switching
- live process monitoring, plus a security scan of every server

One **hub** runs the web UI. Every other server runs a small **agent** (the same `server.js`), which connects *out* to the hub over HTTPS. The servers need no open ports and no VPN.

![TT DevHub: Claude Code chat with a permission card (demo data)](docs/img/code-chat.webp)
*TT DevHub: Claude Code chat with a permission card (demo data)*

```
 browser / phone ──HTTPS──▶  HUB (server.js + public/)  ◀──HTTPS long-poll──  AGENT on server B
                              │  runs `claude -p` jobs                         AGENT on server C …
                              └─ .env + JSON data files (never in git)
```

## Documentation

| Read this | Who | What |
|---|---|---|
| [docs/01-setup-hub.md](docs/01-setup-hub.md) | the person installing it | Install the hub from scratch: Node, Claude Code, `.env`, pm2, HTTPS, voice, push |
| [docs/02-add-servers.md](docs/02-add-servers.md) | admin | Connect more servers (agents) |
| [docs/03-admin-guide.md](docs/03-admin-guide.md) | admin | Team, permissions, projects, approvals, Claude accounts, digest, settings |
| [docs/04-team-guide.md](docs/04-team-guide.md) | every developer / marketing user | Onboarding: sign in, chat, voice, files, projects, requests, good prompts |
| [docs/05-operations.md](docs/05-operations.md) | admin / DevOps | Updates, restarts without losing work, backups, logs, troubleshooting |
| [docs/06-security.md](docs/06-security.md) | everyone who touches the code | Secrets policy, what never goes to git, secret scan, token rotation |
| [docs/07-architecture.md](docs/07-architecture.md) | developers changing the code | How the code is organised, data files, request flow |

## Quick start (hub)

```bash
git clone <this-repo> ~/tt-devhub && cd ~/tt-devhub
npm ci --omit=dev
cp .env.example .env && chmod 600 .env     # fill in: see docs/01-setup-hub.md
pm2 start server.js --name tt-devhub --no-treekill && pm2 save
# open http://127.0.0.1:5393 (or your PUBLIC_URL) and sign in as ADMIN_USERNAME
```

> **Never commit `.env` or any data file.** The repo uses an *allow-list* `.gitignore`: only listed source files can be committed. Run `tools/secret-scan.sh` before every push. See [docs/06-security.md](docs/06-security.md).

## Making a shareable zip

```bash
tools/make-release.sh        # → dist/tt-devhub-<date>.zip (source only, secret-scanned)
```
