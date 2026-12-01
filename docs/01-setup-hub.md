# 1. Install the hub

The hub is the one server that serves the web portal. It also runs Claude Code for its own projects.

## 1.0 One-command install (recommended, about 5 minutes)

Sign in to the server as a **normal user, not root**, copy the zip there, and run:

```bash
unzip tt-devhub-*.zip && cd tt-devhub
bash install.sh
```

The installer asks these questions, one at a time. Press Enter to accept the value shown in `[brackets]`.

| Question | Example | Notes |
|---|---|---|
| Domain for the portal | `devhub.yourcompany.com` | Leave empty to run it on this server only, for now |
| Admin username | `owner` | The one owner account |
| Admin password | Enter = generate | A generated password is shown **once** at the end. Save it. |
| Local port | `5393` | It checks that the port is free |
| Name of this machine | `main` | Shown in the server list |
| Admin only from this server / Tailscale? | `n` | `y` blocks admin sign-in through the public URL |
| Contact e-mail | optional | Used for Let's Encrypt and push notifications |
| HTTPS method | `1` | 1 = Cloudflare Tunnel, 2 = nginx + Let's Encrypt, 3 = skip |
| Voice typing | `n` | About 1.5 GB of Python packages. Needs `python3-venv`. |

**What it does, in order:**

1. **Tools.** It checks Node 18+ and installs Node 22 with `nvm` if Node is missing, all inside your home folder with no sudo. It also installs pm2 and the Claude Code CLI if they are missing. If Claude Code is not signed in yet, it tells you to run `claude` → `/login` in a second terminal and waits for you.
2. **Packages.** It runs `npm ci --omit=dev`.
3. **`.env`.** It writes all settings, a random API token and push-notification keys. The file gets `chmod 600`. If an `.env` already exists, it asks whether to keep it, and keeps a backup either way.
4. **pm2.** It starts the portal as `tt-devhub` with `--no-treekill` and runs `pm2 save`. It also offers to turn on auto-start after a reboot (one sudo command).
5. **HTTPS:**
   - **Cloudflare Tunnel.** It downloads `cloudflared` if needed. It opens the Cloudflare login link (you click **Authorize** once). Then it creates the tunnel, points your domain at it, writes the config and runs the tunnel as the pm2 app `tt-devhub-tunnel`.
   - **nginx.** It writes a site for your domain, tests the config and reloads nginx. Then it gets a Let's Encrypt certificate with certbot. It never touches an nginx site it did not create.
6. **Final check.** It calls the portal locally and on your domain. Then it prints the link, the admin name and, if it generated one, the password.

It is safe to run again, for example after unzipping a newer version. It keeps `.env` and restarts pm2.

**For scripts or CI**, use non-interactive mode:

```bash
TT_DOMAIN=devhub.yourcompany.com TT_ADMIN=owner TT_HTTPS=none bash install.sh --yes
# other variables: TT_PASSWORD TT_PORT TT_SERVER_NAME TT_VOICE=y TT_LOCAL_ONLY=y TT_EMAIL TT_PM2_NAME
```

The sections below are the **manual** way. They are the same steps the installer runs, so you can read them to understand the setup or to fix it by hand.

## 1.1 Requirements

| Need | Version / note |
|---|---|
| Linux server | Ubuntu 22.04+ recommended, 2 vCPU / 4 GB RAM minimum (8 GB if you enable voice) |
| A normal Linux user | e.g. `devhub`. **Do not run as root.** Claude Code runs with this user's rights. |
| Node.js | 20 LTS or newer (18 works). `nvm` is fine. |
| pm2 | `npm i -g pm2` |
| Claude Code CLI | `npm i -g @anthropic-ai/claude-code` (or the native installer), signed in once as that user |
| git, curl, tar, zip | standard packages |
| HTTPS in front | Cloudflare Tunnel (recommended) or nginx + certbot |
| Python 3.10+ (optional) | only for server-side voice transcription (phones / home-screen app) |

## 1.2 Get the code

```bash
sudo adduser devhub && sudo -iu devhub          # or use an existing non-root user
git clone <repo-url> ~/tt-devhub
cd ~/tt-devhub
npm ci --omit=dev
```

## 1.3 Sign in to Claude Code (once)

```bash
claude            # then /login in the CLI and finish the browser sign-in
which claude      # → put this path in CLAUDE_BIN below
```

You can add more Claude plans later from the portal (**Claude accounts → Connect account**). That page does the OAuth sign-in in the browser. No API key is needed.

## 1.4 Create `.env`

```bash
cp .env.example .env
chmod 600 .env
openssl rand -hex 24     # run 2× — one for ADMIN_PASSWORD, one for ADMIN_TOKEN
nano .env
```

| Key | Required | Meaning |
|---|---|---|
| `ADMIN_USERNAME` | yes | The single admin login, e.g. `owner`. |
| `ADMIN_PASSWORD` | yes | Admin password. Long and random. |
| `ADMIN_TOKEN` | yes | API token, used by the `devhub` CLI and to create agent tokens. Long and random. |
| `ADMIN_LOCAL_ONLY` | recommended | `true` lets the admin sign in only from localhost or Tailscale, never through the public URL. |
| `HOST` | yes | Bind address(es), comma separated. Use `127.0.0.1` behind a tunnel or nginx. |
| `PORT` | yes | Default `5393`. |
| `PUBLIC_URL` | yes | The public https address, e.g. `https://devhub.yourcompany.com`. |
| `CLAUDE_BIN` | yes | Output of `which claude`. |
| `SERVER_NAME` | no | Name of this machine in the server list (default `main`). |
| `CLAUDE_DIR` | no | Defaults to `~/.claude`. |
| `WORKSPACES_DIR` | no | Folder for marketing users' own workspaces. Defaults to `~/tt-devhub-workspaces`. |
| `VAPID_PUBLIC` / `VAPID_PRIVATE` / `VAPID_SUBJECT` | no | Web push notifications. Generate with `npx web-push generate-vapid-keys`. |

`.env` is the **only** place for secrets. The code reads it at start. It is git-ignored and must never be copied into code, docs, chats or tickets.

## 1.5 Start it with pm2

```bash
pm2 start server.js --name tt-devhub --no-treekill
pm2 save
pm2 startup          # run the printed sudo command once, so it starts after a reboot
curl -s http://127.0.0.1:5393/ | head -3           # should print HTML
```

> **Always use `--no-treekill`.** Without it, every pm2 restart also kills the running Claude jobs, and queued messages fail. See [05-operations.md](05-operations.md#restart-without-losing-work).

## 1.6 HTTPS

The portal must be served over **https**. Browsers allow the microphone, the installable app and push notifications only on https.

### Option A: Cloudflare Tunnel (no open port)

```bash
cloudflared tunnel login
cloudflared tunnel create tt-devhub
cloudflared tunnel route dns tt-devhub devhub.yourcompany.com
```

Create `~/.cloudflared/tt-devhub.yml`:

```yaml
tunnel: <tunnel-id>
credentials-file: /home/devhub/.cloudflared/<tunnel-id>.json
ingress:
  - hostname: devhub.yourcompany.com
    service: http://127.0.0.1:5393
  - service: http_status:404
```

Then start the tunnel and save it:

```bash
pm2 start cloudflared --name tt-devhub-tunnel -- tunnel --no-autoupdate --config ~/.cloudflared/tt-devhub.yml run
pm2 save
```

### Option B: nginx

```nginx
server {
  server_name devhub.yourcompany.com;
  client_max_body_size 64m;              # chat attachments up to ~60 MB
  location / {
    proxy_pass http://127.0.0.1:5393;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;                 # live chat output
    proxy_read_timeout 300s;             # agent long-poll + big uploads
  }
}
```

Then run `sudo certbot --nginx -d devhub.yourcompany.com`.

## 1.7 Voice transcription on the server (optional, recommended for phones)

Desktop Chrome and Edge can recognise speech in the browser. Phones, the iOS home-screen app and mixed Gujarati/Hindi/English speech work best with the built-in Whisper worker, which keeps all audio on your server.

```bash
cd ~/tt-devhub
python3 -m venv stt/venv
stt/venv/bin/pip install -r stt/requirements.txt
```

- The hub finds `stt/venv/bin/python3` and starts `stt/worker.py` by itself the first time someone uses the mic.
- The first run downloads the Whisper `small` model, about 500 MB.
- To use another model, set `STT_MODEL=medium` (more accurate, about 2× slower, needs more RAM).

## 1.8 First sign-in checklist

1. Open `PUBLIC_URL` (or `http://127.0.0.1:5393` over Tailscale or SSH tunnel if `ADMIN_LOCAL_ONLY=true`) and sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
2. Go to **Settings** and set the brand name and logos, the marketing profile (the brand voice for marketing users) and AI review of requests.
3. Go to **Claude accounts** and check that the main account shows its usage. Optionally connect a second plan and turn on auto-switch.
4. Go to **Team** and create the team members ([03-admin-guide.md](03-admin-guide.md#team)).
5. Go to **Projects** and create the projects with their server and folders.
6. Go to **Servers** and add the other servers ([02-add-servers.md](02-add-servers.md)).
7. On your phone, open the portal, choose *Add to Home Screen*, allow notifications and test the mic.

What you should see:

![Sign-in page](img/login.webp)
*Sign-in page*

![Step 2: Settings](img/settings.webp)
*Step 2: Settings*

![Step 3: Claude accounts](img/accounts.webp)
*Step 3: Claude accounts*

![Step 4: Team](img/team.webp)
*Step 4: Team*

## 1.9 Public landing page (optional)

`/about` is a public, SEO-friendly product page. It uses screenshots with **fictional data** from `public/landing-img/`.

- All other pages need a sign-in.
- To regenerate the screenshots, see `tools/landing-shots/README.md`. Never screenshot the real portal for marketing.
