# 5. Operations

## Where things live (hub)

| Path | What | In git? | Back up? |
|---|---|---|---|
| `server.js`, `public/`, `devhub`, `*.sh`, `stt/worker.py`, `docs/`, `tools/` | source code | ✅ | via git |
| `.env` | secrets and config | ❌ never | ✅ (encrypted, offline) |
| `users.json`, `roles.json`, `servers.json`, `settings.json`, `projects.json`, `push.json`, `notes.json` | team, agent tokens, settings, projects, push subscriptions, personal notes | ❌ | ✅ daily |
| `claude-*.json` | connected Claude accounts (tokens), usage history, auto-switch / retry state | ❌ | ✅ (contains tokens) |
| `requests.json`, `requests-img/`, `digests.json` | requests and screenshots, daily digests | ❌ | ✅ |
| `jobs/` | logs of portal-started Claude runs (can grow; safe to prune files older than 60 days) | ❌ | optional |
| `audit.log`, `activity.json`, `monitor.json`, `.cache.json` | audit trail, activity, uptime monitor, session-index cache | ❌ | audit.log ✅ |
| `~/.claude/projects/` | the Claude Code sessions themselves | ❌ | ✅ |
| `stt/venv/` | Python env for voice (rebuild with pip) | ❌ | no |

Example nightly backup (keep the archive private; it contains tokens):

```bash
tar -czf ~/backups/devhub-$(date +%F).tgz -C ~ \
  --exclude='tt-devhub/node_modules' --exclude='tt-devhub/stt/venv' --exclude='tt-devhub/jobs' \
  tt-devhub .claude/projects
chmod 600 ~/backups/devhub-*.tgz
```

## Restart without losing work

A restart must never kill running Claude jobs.

- **Always** restart with `pm2 restart tt-devhub --no-treekill`, and start the hub with `--no-treekill`.
- The new hub process re-attaches to the jobs that are still running, and runs the queued messages afterwards.
- With pm2's default tree-kill, a restart kills the jobs, and queued messages fail about 5 seconds later.
- The hub detects a tree-kill start and fixes itself once. Still, use the flag.

If you restart from *inside* a portal chat, restart only after the current answer has finished:

```bash
echo <claude-pid> > restart.wait
pm2 start restart-when-idle.sh --name tt-devhub-restart --no-autorestart
```

`restart-when-idle.sh` does the following:

- waits for that pid
- waits for any other hub-started Claude run (up to 15 minutes)
- restarts with `--no-treekill`, saves pm2 and removes itself

## Updating the code

**From a new zip:** unzip it over the old folder from its parent, e.g. `cd ~ && unzip -o tt-devhub-*.zip` (it unpacks into `tt-devhub/`). Then run `bash install.sh` and answer **y** to "keep .env". Your `.env` and data files are not in the zip, so they are never overwritten.

**From git:**

```bash
cd ~/tt-devhub
git pull
npm ci --omit=dev               # only if package-lock.json changed
node --check server.js          # syntax check before restarting
pm2 restart tt-devhub --no-treekill    # or restart-when-idle.sh if jobs are running
```

The agents on the other servers update themselves within about a minute: they compare `CODE_VER`, the hash of `server.js`.

## Logs

| What | Where |
|---|---|
| Hub stdout / errors | `pm2 logs tt-devhub` (`~/.pm2/logs/tt-devhub-*.log`) |
| Tunnel | `pm2 logs tt-devhub-tunnel` |
| Every user action | `audit.log` (also shown on **Activity**) |
| One Claude run | `jobs/<id>.*` (also shown in the chat) |
| Restarts | `restart.log` |

## Troubleshooting

| Symptom | Check / fix |
|---|---|
| Portal does not load | `pm2 status`; `curl 127.0.0.1:5393/`; `pm2 logs tt-devhub --err` |
| Login works locally but not via the public URL | `PUBLIC_URL` must be the exact https address. With `ADMIN_LOCAL_ONLY=true` the admin can't sign in through the tunnel (by design). |
| Mic button does nothing | The page must be on https. The browser or phone must allow the mic. For the home-screen app, install server voice (setup §1.7). |
| Voice: "speech-to-text is not installed" | create `stt/venv` and `pip install -r stt/requirements.txt` |
| Voice worker exits with 137 | out of memory. Use the `small` model or add RAM/swap. |
| Claude says "limit reached" | Check **Claude accounts**. Connect a second plan and turn on auto-switch and auto-retry. |
| Queued messages fail right after a restart | The hub was restarted with tree-kill. Run `pm2 restart tt-devhub --no-treekill && pm2 save`. |
| Server shows "offline" | On that server: `pm2 logs tt-devhub` should say `relay connected`. Check that the server can reach the hub URL (`curl -I <hub>`). |
| Push notifications missing | VAPID keys set? The user allowed notifications? iPhone needs the home-screen app (iOS 16.4+). |
| Security finding "program file was deleted" under `node_modules` | Usually a package update on a running app. Restart that app. |
| Disk filling up | prune `jobs/` and old `~/.claude/projects/*/*.jsonl`; check `pm2 flush` |
