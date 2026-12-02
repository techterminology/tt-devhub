# 7. Architecture (for developers changing the code)

TT DevHub is deliberately small:

- **one Node.js file** for the backend, with no framework
- **one HTML file** for the app, plus one dashboard script
- **no database**, only JSON files written atomically with `chmod 600`

The only npm dependencies are `ssh2` (for adding a server over SSH), `web-push` (for notifications) and `codemirror` (the file editor, vendored as `public/vendor/cm-bundle.*`).

## Files

| File | Role |
|---|---|
| `server.js` | The whole backend: HTTP server, auth, Claude job runner, hub↔agent relay, monitors, AI features. The same file runs as the **hub** (no `HUB_URL`) or as an **agent** (`HUB_URL` set). |
| `public/index.html` | Single-page app: CSS, menu, Code/chat, Sessions, Projects, Team, Servers, Accounts, Settings… |
| `public/dashboard.js` | Dashboard page: alerts, team usage, digest, *My workspace*. |
| `public/access.js` | Team page tabs: Access matrix, Roles, bulk changes. It wraps the classic member list from `index.html`. |
| `public/login.html`, `public/landing.html` | Sign-in page; public `/about` landing page. |
| `public/sw.js`, `manifest.webmanifest`, icons | Installable app and push notifications. |
| `devhub` | Admin CLI (`devhub ls`, `devhub run "…"`, `devhub user add …`, `devhub server add …`). Uses `ADMIN_TOKEN`. |
| `install.sh` | One-command interactive installer for the **hub**: tools, `npm ci`, `.env`, pm2, HTTPS and a health check. It is safe to re-run. |
| `install-agent.sh` | Installer for other servers. The hub serves it at `/agent/install.sh` with its URL filled in. |
| `restart-when-idle.sh` | Restarts the hub safely once Claude runs have finished. |
| `stt/worker.py` | Whisper speech-to-text worker. It is started on demand and stops after 10 idle minutes. |
| `tools/` | Secret scan, release zip, and the landing-page screenshot generator. |
| `docs/` | These guides. `server.js` renders them with its own small Markdown renderer (`mdHtml`) for the portal Docs page and the public share docs site (`sharePage`). |

Each folder has a `README.md` that explains its files.

## `server.js` map (search for these section headers)

| Section | What it does |
|---|---|
| `config` / `helpers` / `users` | Loads `.env`, small utilities, sessions and cookies, roles (`admin` / `developer` / `marketing`), permissions |
| `session index` | Reads `~/.claude/projects/**.jsonl` and caches the summaries in `.cache.json` |
| `headless jobs` | Starts `claude -p --output-format stream-json` as a **detached** process with a FIFO stdin; streams events to `jobs/`; queues messages |
| `automatic account failover` / `Claude accounts` / `connect … (OAuth)` | Account pool, usage tracking, the switch at 98 %, auto-retry, the `claude setup-token` sign-in through a pty |
| `routes` | `route(method, regex, handler)` table. `HUB_ONLY` lists the routes the hub answers itself; everything else is forwarded to the server the user selected. |
| `relay` | Agents long-poll the hub (`/agent/poll`, answer on `/agent/reply`), and the hub tunnels API calls to them |
| `add a server over SSH` / `agent bundle` / `agent version` | Install and self-update of agents. The agent version is `CODE_VER`, the sha256 of `server.js`. |
| `Apps` / `realtime monitor` / `security watch` | pm2, Docker and port discovery; uptime and SSL checks every minute; suspicious-process scan |
| `Requests` / `AI review` / `Approve & build` | Team request flow with Claude doing intake and building |
| `sign-in & access log` | Logins, devices, office hours, alerts |
| `Team usage + daily AI summary` | `/api/team-usage`, `/api/digest` (auto at 20:30 IST) |
| `Projects` | `projects.json`, groups, pins, private sessions, project-aware session list |
| `access roles` / `roles (admin only)` / `access overview` | `roles.json`. A role's settings are copied onto each member, and its folders are added live by `foldersOn()`. `/api/roles*`, `/api/access` (who reaches what, and where the access comes from), `/api/access/bulk` |
| `personal notes` / `prompt coach` / `speech-to-text` | `/api/my-notes`, `/api/prompt-help`, `/api/stt` |

## Request flow: one chat message

1. The browser sends `POST /api/jobs` with the text and any attachments (base64).
2. The hub checks the session and permissions. If the user picked another server, the request is relayed to that agent.
3. The target machine saves the attachments to `<project>/.devhub-uploads/`. Images also go to Claude inline.
4. It then picks a Claude account (from the pool, if enabled) and spawns `claude -p` detached.
5. Stream-JSON events are written to `jobs/<id>`. The browser reads `GET /api/jobs/<id>/stream?from=n` and renders the steps live.
6. Messages sent while Claude is still running are queued on the job and run after it.
7. If the run fails, the auto-retry scheduler retries it with back-off.
8. If Claude asks for permission, the run pauses in **Approvals** until the admin answers.

## AI helpers

The digest, request review and prompt coach call `claude -p --json-schema <schema>` through `reqAiCall()` and read `structured_output`. Prompts and schemas sit next to each feature in `server.js`.

## Conventions

- **Light theme only**, and keep the UI uncluttered.
- Every new data file is written with mode `0o600`. Do **not** add it to `.gitignore`: the allow-list already keeps it out.
- Any new secret goes into `.env` and, with a dummy value, into `.env.example`. Never use a real fallback.
- After changing `server.js`, run `node --check server.js`. Restart with `--no-treekill`; the agents then update themselves.
- Bump the `?v=` query on `dashboard.js` / `access.js` in `index.html` when you change it, so browsers fetch the new file.
