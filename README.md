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

## Quick start: one command

Copy the zip to the server (as a normal user, not root), then:

```bash
unzip tt-devhub-*.zip && cd tt-devhub
bash install.sh
```

The installer asks a few questions, one at a time:

1. Your domain, e.g. `devhub.yourcompany.com`.
2. The admin username.
3. A password (or press Enter and it makes a strong one).
4. The port.
5. A name for this server.
6. How to do HTTPS: Cloudflare Tunnel, nginx + Let's Encrypt, or skip.
7. Whether to add voice typing.

It then does the rest by itself:

1. Installs Node, pm2 and Claude Code if they are missing.
2. Runs `npm ci`.
3. Writes `.env` with random secrets and locks it with `chmod 600`.
4. Starts the portal with pm2.
5. Connects your domain over HTTPS.
6. Checks that the portal answers.
7. Prints your link.

Running it again is safe, because it keeps your `.env`. The details and the manual steps are in [docs/01-setup-hub.md](docs/01-setup-hub.md).

```
  ━━ 1. Tools: Node.js, pm2, Claude Code
    ✓ Node.js v22.x   ✓ pm2   ✓ Claude Code signed in
  ━━ 2. A few questions
    ? Domain for the portal: devhub.yourcompany.com
    ? Admin username [admin]: owner
    ? Admin password [Enter = generate a strong one]:
    ? How should devhub.yourcompany.com reach this server over HTTPS?  1) Cloudflare Tunnel …
  ━━ 3–7. packages · .env · pm2 · HTTPS · final check
  ╭───────────────────────────────────────────╮
  │  TT DevHub is live                        │
  │  Open:  https://devhub.yourcompany.com    │
  ╰───────────────────────────────────────────╯
```

## Folder map

Every folder has its own `README.md` that explains what is inside.

| Path | What |
|---|---|
| `install.sh` | One-command installer for the hub (interactive) |
| `server.js` | The whole backend: API, Claude runner, agent relay, docs and share pages |
| `public/` | The web app: portal UI, sign-in page, landing page, PWA files ([README](public/README.md)) |
| `docs/` | These guides plus their screenshots ([README](docs/README.md)) |
| `tools/` | Release zip, secret scan, screenshot scripts ([README](tools/README.md)) |
| `stt/` | Optional voice transcription worker (Whisper) ([README](stt/README.md)) |
| `brand/` | Logo and icon source files ([README](brand/README.md)) |
| `devhub` | Command-line client for the hub API |
| `install-agent.sh` | Installer for the *other* servers (served by the hub as a one-liner) |
| `restart-when-idle.sh` | Restart pm2 only when no Claude run is going |
| `.env.example` | Every setting, with comments. The real `.env` is never committed. |

> **Never commit `.env` or any data file.** The repo uses an *allow-list* `.gitignore`: only listed source files can be committed. Run `tools/secret-scan.sh` before every push. See [docs/06-security.md](docs/06-security.md).

## Making a shareable zip

```bash
tools/make-release.sh        # → dist/tt-devhub-<date>.zip (source only, secret-scanned)
```
