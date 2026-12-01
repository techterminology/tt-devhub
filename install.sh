#!/usr/bin/env bash
# ============================================================================
#  TT DevHub — one-command installer for the HUB (the server that serves the portal)
#
#    unzip tt-devhub-*.zip && cd tt-devhub && bash install.sh
#
#  It asks a few questions one by one (domain, admin name, HTTPS method …),
#  then does everything else:  Node + pm2 + Claude CLI check/install → npm ci →
#  .env with random secrets (chmod 600) → pm2 start → HTTPS (Cloudflare Tunnel
#  or nginx + Let's Encrypt) → optional voice → health check → prints your URL.
#
#  Re-running is safe: an existing .env is kept unless you choose to replace it.
#
#  Non-interactive (CI / scripted):  bash install.sh --yes  with any of these env vars
#    TT_DOMAIN=devhub.example.com  TT_ADMIN=owner  TT_PASSWORD=…  TT_PORT=5393
#    TT_SERVER_NAME=main  TT_HTTPS=cloudflare|nginx|none  TT_VOICE=y|n  TT_PM2_NAME=tt-devhub
#    TT_LOCAL_ONLY=y|n  TT_EMAIL=you@example.com (Let's Encrypt / push contact)
#  Other flags:  --skip-deps (do not install Node/pm2/Claude)  --help
# ============================================================================
set -Eeuo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"
YES=0; SKIP_DEPS=0
for a in "$@"; do case "$a" in
  -y|--yes) YES=1;; --skip-deps) SKIP_DEPS=1;;
  -h|--help) sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit 0;;
  *) echo "unknown option: $a  (try --help)"; exit 1;; esac; done

# ---------- look & feel ----------
if [ -t 1 ]; then B=$'\e[1m'; D=$'\e[2m'; R=$'\e[31m'; G=$'\e[32m'; Y=$'\e[33m'; C=$'\e[36m'; N=$'\e[0m'; else B= D= R= G= Y= C= N=; fi
STEP=0
step() { STEP=$((STEP+1)); printf '\n%s━━ %s. %s%s\n' "$C$B" "$STEP" "$1" "$N"; }
ok()   { printf '  %s✓%s %s\n' "$G" "$N" "$1"; }
info() { printf '  %s•%s %s\n' "$D" "$N" "$1"; }
warn() { printf '  %s!%s %s\n' "$Y" "$N" "$1"; }
die()  { printf '\n  %s✗ %s%s\n\n' "$R" "$1" "$N"; exit 1; }
trap 'die "failed at line $LINENO: $BASH_COMMAND  (fix the problem and run  bash install.sh  again — it is safe to re-run)"' ERR

# input comes from the terminal, so  curl … | bash  works too
TTY=""; if [ "$YES" = 0 ] && ( : < /dev/tty ) 2>/dev/null; then TTY=/dev/tty; fi
ask() { # ask VAR "question" "default"
  local __v="$1" __q="$2" __d="${3:-}" __a=""
  if [ -n "$TTY" ]; then
    printf '  %s?%s %s%s: ' "$C" "$N" "$__q" "${__d:+ ${D}[$__d]${N}}" > "$TTY"
    IFS= read -r __a < "$TTY" || true
  fi
  printf -v "$__v" '%s' "${__a:-$__d}"
}
ask_secret() { # ask_secret VAR "question"   (empty answer = generate)
  local __v="$1" __q="$2" __a="" __b=""
  if [ -n "$TTY" ]; then
    while :; do
      printf '  %s?%s %s %s[Enter = generate a strong one]%s: ' "$C" "$N" "$__q" "$D" "$N" > "$TTY"
      IFS= read -rs __a < "$TTY" || true; echo > "$TTY"
      [ -z "$__a" ] && break
      [ ${#__a} -ge 10 ] || { warn "use at least 10 characters"; continue; }
      printf '  %s?%s type it again: ' "$C" "$N" > "$TTY"; IFS= read -rs __b < "$TTY" || true; echo > "$TTY"
      [ "$__a" = "$__b" ] && break; warn "the two entries do not match — try again"
    done
  fi
  printf -v "$__v" '%s' "$__a"
}
yesno() { # yesno "question" y|n   → exit status
  local _yn; ask _yn "$1 (y/n)" "$2"; [[ "$_yn" =~ ^[Yy] ]]
}
choose() { # choose VAR "question" default "1|label" "2|label" …
  local _cv="$1" _cq="$2" _cd="$3" _ca; shift 3
  if [ -n "$TTY" ]; then printf '  %s?%s %s\n' "$C" "$N" "$_cq" > "$TTY"; for o in "$@"; do printf '      %s) %s\n' "${o%%|*}" "${o#*|}" > "$TTY"; done; fi
  ask _ca "choice" "$_cd"; printf -v "$_cv" '%s' "$_ca"
}
rand() { head -c 64 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | cut -c1-"${1:-32}"; }
have() { command -v "$1" >/dev/null 2>&1; }
SUDO=""; [ "$(id -u)" = 0 ] || SUDO="sudo"
can_sudo() { [ -z "$SUDO" ] || { have sudo && { sudo -n true 2>/dev/null || { [ -n "$TTY" ] && sudo -v < "$TTY"; }; }; }; }

printf '\n%s  TT DevHub installer%s  %s(hub · %s)%s\n' "$B" "$N" "$D" "$DIR" "$N"
[ -f server.js ] && [ -f package.json ] || die "run this from inside the unzipped tt-devhub folder (server.js not found)"
[ "$(id -u)" != 0 ] || die "do not run as root. Claude Code runs with this user's rights.
    Create a normal user first:  sudo adduser devhub && sudo -iu devhub   then run  bash install.sh  again."
[ "$(uname -s)" = Linux ] || warn "made for Linux (Ubuntu 22.04+). Other systems may need manual steps."

# ============================================================================
step "Tools: Node.js, pm2, Claude Code"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1 || true
export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:$PATH"
for t in curl tar openssl; do have "$t" || die "'$t' is missing. Install it:  sudo apt install -y curl tar openssl"; done
node_ok() { have node && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ]; }
if ! node_ok; then
  [ "$SKIP_DEPS" = 0 ] || die "Node.js 18+ is required"
  info "Node.js 18+ not found — installing Node 22 LTS with nvm (in your home folder, no sudo)"
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | PROFILE=/dev/null bash >/dev/null 2>&1
  export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"
  nvm install 22 >/dev/null && nvm alias default 22 >/dev/null
  grep -q 'NVM_DIR' "$HOME/.bashrc" 2>/dev/null || printf '\nexport NVM_DIR="$HOME/.nvm"\n[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"\n' >> "$HOME/.bashrc"
fi
node_ok || die "Node.js install failed — install Node 20+ yourself and re-run"
ok "Node.js $(node -v)"
# global npm installs without sudo when Node came from the system package
npm_g() { if [ -w "$(npm prefix -g)/lib" ] 2>/dev/null; then npm i -g "$@" >/dev/null 2>&1; else npm config set prefix "$HOME/.npm-global" >/dev/null; npm i -g "$@" >/dev/null 2>&1;
  grep -q '.npm-global/bin' "$HOME/.bashrc" 2>/dev/null || echo 'export PATH="$HOME/.npm-global/bin:$PATH"' >> "$HOME/.bashrc"; fi; }
if ! have pm2; then [ "$SKIP_DEPS" = 0 ] || die "pm2 is required (npm i -g pm2)"; info "installing pm2"; npm_g pm2; fi
have pm2 || die "pm2 install failed — run  npm i -g pm2  and re-run"
ok "pm2 $(pm2 -v 2>/dev/null | tail -1)"
find_claude() { command -v claude 2>/dev/null || for f in "$HOME/.local/bin/claude" "$HOME/.claude/local/claude" "$HOME/.npm-global/bin/claude" /usr/local/bin/claude; do [ -x "$f" ] && { echo "$f"; return; }; done; }
CLAUDE_BIN="$(find_claude || true)"
if [ -z "$CLAUDE_BIN" ] && [ "$SKIP_DEPS" = 0 ]; then
  if yesno "Claude Code CLI not found. Install it now?" y; then info "installing Claude Code"; npm_g @anthropic-ai/claude-code; CLAUDE_BIN="$(find_claude || true)"; fi
fi
if [ -n "$CLAUDE_BIN" ]; then ok "Claude Code at $CLAUDE_BIN"; else warn "Claude Code not installed — the portal starts, but chats need it.  npm i -g @anthropic-ai/claude-code"; fi
signed_in() { [ -s "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/.credentials.json" ] || { [ -n "$CLAUDE_BIN" ] && "$CLAUDE_BIN" auth status 2>/dev/null | grep -qiE 'logged in|signed in|"loggedIn": *true'; }; }
if [ -n "$CLAUDE_BIN" ] && ! signed_in; then
  warn "Claude Code is not signed in yet."
  if [ -n "$TTY" ]; then
    info "Open a SECOND terminal on this server as $(whoami), run:  ${B}claude${N}  then type  ${B}/login${N}  and finish the browser sign-in."
    info "(You can also skip and connect a Claude plan later in the portal: Claude accounts → Connect account.)"
    ask _dummy "Press Enter when done (or to skip)" ""
    signed_in && ok "Claude Code signed in" || warn "still not signed in — do it later, chats will not run until then"
  fi
elif [ -n "$CLAUDE_BIN" ]; then ok "Claude Code signed in"; fi

# ============================================================================
step "A few questions"
KEEP_ENV=0
if [ -f .env ]; then
  warn "an .env already exists here (a previous install)."
  if yesno "Keep it and only refresh code, packages and pm2?" y; then KEEP_ENV=1; fi
fi
envget() { grep -E "^$1=" .env 2>/dev/null | tail -1 | cut -d= -f2-; }
if [ "$KEEP_ENV" = 1 ]; then
  PORT="$(envget PORT)"; PORT="${PORT:-5393}"; PUB="$(envget PUBLIC_URL)"; DOMAIN="${PUB#https://}"; DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN%%/*}"
  ADMIN="$(envget ADMIN_USERNAME)"; ADMIN="${ADMIN:-admin}"; PASSWORD=""; GEN_PW=0
  ok "using existing .env (admin: $ADMIN, port: $PORT${DOMAIN:+, domain: $DOMAIN})"
fi
if [ "$KEEP_ENV" = 0 ]; then
  info "Press Enter to accept the [default]."
  while :; do
    ask DOMAIN "Domain for the portal (e.g. devhub.yourcompany.com, empty = no domain yet)" "${TT_DOMAIN:-}"
    DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN%%/*}"; DOMAIN="$(echo "$DOMAIN" | tr 'A-Z' 'a-z')"
    [ -z "$DOMAIN" ] || [[ "$DOMAIN" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]] && break
    warn "that does not look like a domain name"; [ -n "$TTY" ] || die "invalid TT_DOMAIN"
  done
  while :; do
    ask ADMIN "Admin username (the one owner account)" "${TT_ADMIN:-admin}"; ADMIN="$(echo "$ADMIN" | tr 'A-Z' 'a-z')"
    [[ "$ADMIN" =~ ^[a-z][a-z0-9._-]{1,31}$ ]] && break; warn "2–32 letters/digits/._- , starting with a letter"; [ -n "$TTY" ] || die "invalid TT_ADMIN"
  done
  PASSWORD="${TT_PASSWORD:-}"; [ -n "$PASSWORD" ] || ask_secret PASSWORD "Admin password"
  GEN_PW=0; [ -n "$PASSWORD" ] || { PASSWORD="$(rand 20)"; GEN_PW=1; }
  while :; do
    ask PORT "Local port for the portal" "${TT_PORT:-5393}"
    [[ "$PORT" =~ ^[0-9]{2,5}$ ]] && [ "$PORT" -ge 1024 ] && [ "$PORT" -le 65535 ] || { warn "pick a number 1024–65535"; [ -n "$TTY" ] || die "invalid TT_PORT"; continue; }
    if (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then warn "port $PORT is already in use on this server — pick another"; [ -n "$TTY" ] || die "port $PORT busy"; continue; fi
    break
  done
  ask SERVER_NAME "Name of this machine in the server list" "${TT_SERVER_NAME:-main}"; SERVER_NAME="$(echo "$SERVER_NAME" | tr 'A-Z ' 'a-z-' | tr -dc 'a-z0-9-')"; SERVER_NAME="${SERVER_NAME:-main}"
  LOCAL_ONLY=false
  if [ "${TT_LOCAL_ONLY:-n}" = y ] || { [ -n "$TTY" ] && yesno "Allow the admin to sign in ONLY from this server / Tailscale (never through the public URL)?" n; }; then LOCAL_ONLY=true; fi
  ask EMAIL "Contact e-mail (Let's Encrypt + push notifications; optional)" "${TT_EMAIL:-}"
fi
PM2_NAME="${TT_PM2_NAME:-tt-devhub}"
if pm2 jlist 2>/dev/null | node -e 'const n=process.argv[1],d=process.argv[2];let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{try{const a=JSON.parse(s).find(p=>p.name===n);process.exit(a&&a.pm2_env.pm_cwd!==d?0:1)}catch{process.exit(1)}})' "$PM2_NAME" "$DIR"; then
  warn "a pm2 app called '$PM2_NAME' already runs from another folder"
  ask PM2_NAME "pm2 name for this install" "$PM2_NAME-2"
fi
HTTPS_DEF=3; if [ -n "${DOMAIN:-}" ] && [ "$KEEP_ENV" = 0 ]; then HTTPS_DEF=1; fi
case "${TT_HTTPS:-}" in cloudflare) HTTPS_DEF=1;; nginx) HTTPS_DEF=2;; none) HTTPS_DEF=3;; esac
if [ -n "${DOMAIN:-}" ]; then
  choose HTTPS "How should ${DOMAIN} reach this server over HTTPS?" "$HTTPS_DEF" \
    "1|Cloudflare Tunnel  (recommended · no open ports · domain must be on Cloudflare)" \
    "2|nginx + Let's Encrypt  (needs sudo, ports 80/443 open, DNS A-record → this server)" \
    "3|Skip  (already set up, or do it later)"
else HTTPS=3; fi
VOICE=n
if [ "${TT_VOICE:-}" = y ] || { [ -z "${TT_VOICE:-}" ] && [ -n "$TTY" ] && have python3 && yesno "Install server-side voice typing (Whisper, ~1.5 GB, best for phones)?" n; }; then VOICE=y; fi

# ============================================================================
step "Install packages"
if [ -f package-lock.json ]; then npm ci --omit=dev --no-audit --no-fund >/dev/null 2>&1 || npm install --omit=dev --no-audit --no-fund >/dev/null; else npm install --omit=dev --no-audit --no-fund >/dev/null; fi
ok "node packages installed"
chmod 755 devhub restart-when-idle.sh install-agent.sh 2>/dev/null || true

# ============================================================================
step "Configuration (.env)"
if [ "$KEEP_ENV" = 0 ]; then
  [ -f .env ] && { cp -p .env ".env.bak-$(date +%Y%m%d-%H%M%S)"; info "old .env saved as .env.bak-*"; }
  PUBLIC_URL="http://127.0.0.1:$PORT"; [ -n "${DOMAIN:-}" ] && PUBLIC_URL="https://$DOMAIN"
  VAPID="$(node -e 'try{const k=require("web-push").generateVAPIDKeys();console.log(k.publicKey+" "+k.privateKey)}catch{console.log(" ")}')"
  umask 077
  cat > .env <<EOF
# TT DevHub — written by install.sh on $(date -u +%Y-%m-%d). Secrets live ONLY here. Never commit or share this file.
ADMIN_USERNAME=$ADMIN
ADMIN_PASSWORD=$PASSWORD
ADMIN_TOKEN=$(rand 48)
ADMIN_LOCAL_ONLY=$LOCAL_ONLY
HOST=127.0.0.1
PORT=$PORT
PUBLIC_URL=$PUBLIC_URL
SERVER_NAME=$SERVER_NAME
${CLAUDE_BIN:+CLAUDE_BIN=$CLAUDE_BIN}
VAPID_PUBLIC=${VAPID%% *}
VAPID_PRIVATE=${VAPID##* }
VAPID_SUBJECT=mailto:${EMAIL:-admin@${DOMAIN:-localhost}}
EOF
  umask 022
  chmod 600 .env
  ok ".env written (chmod 600): random API token$([ -n "${VAPID// /}" ] && echo ", push-notification keys")"
else
  chmod 600 .env; ok ".env kept"
fi

# ============================================================================
step "Start the portal with pm2"
pm2 delete "$PM2_NAME" >/dev/null 2>&1 || true
pm2 start "$DIR/server.js" --name "$PM2_NAME" --cwd "$DIR" --no-treekill >/dev/null
pm2 save >/dev/null 2>&1 || true
UP=0; for i in $(seq 1 30); do curl -fs -o /dev/null "http://127.0.0.1:$PORT/" && { UP=1; break; }; sleep 1; done
[ "$UP" = 1 ] || { pm2 logs "$PM2_NAME" --lines 30 --nostream 2>/dev/null | tail -30; die "the portal did not answer on port $PORT (log above)"; }
ok "running — pm2 app '$PM2_NAME' on 127.0.0.1:$PORT"
if ! systemctl list-unit-files 2>/dev/null | grep -q "pm2-$(whoami)"; then
  STARTUP="$(pm2 startup systemd -u "$(whoami)" --hp "$HOME" 2>/dev/null | grep -E '^sudo ' | tail -1 || true)"
  if [ -n "$STARTUP" ] && [ -n "$TTY" ] && yesno "Start the portal automatically after a reboot (runs one sudo command)?" y && can_sudo; then
    eval "$STARTUP" >/dev/null && pm2 save >/dev/null && ok "auto-start after reboot enabled" || warn "could not enable auto-start; run:  pm2 startup  later"
  else info "for auto-start after reboot, later run:  pm2 startup   (and the sudo line it prints), then  pm2 save"; fi
else ok "auto-start after reboot already enabled"; fi

# ============================================================================
URL="http://127.0.0.1:$PORT"
case "${HTTPS:-3}" in
1)
  step "HTTPS with Cloudflare Tunnel → https://$DOMAIN"
  if ! have cloudflared; then
    ARCH="$(uname -m)"; case "$ARCH" in x86_64) ARCH=amd64;; aarch64|arm64) ARCH=arm64;; *) die "no cloudflared build for $ARCH";; esac
    info "downloading cloudflared to ~/.local/bin"; mkdir -p "$HOME/.local/bin"
    curl -fsSL -o "$HOME/.local/bin/cloudflared" "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-$ARCH"
    chmod 755 "$HOME/.local/bin/cloudflared"
  fi
  CF="$(command -v cloudflared)"; ok "cloudflared $("$CF" --version 2>/dev/null | awk '{print $3}')"
  if [ ! -s "$HOME/.cloudflared/cert.pem" ]; then
    [ -n "$TTY" ] || die "Cloudflare login needs a browser — run the installer interactively, or use TT_HTTPS=none"
    info "A Cloudflare link appears below. Open it in your browser, pick the zone of ${B}$DOMAIN${N}, click Authorize."
    "$CF" tunnel login
  fi
  TUN="$PM2_NAME"
  if ! "$CF" tunnel info "$TUN" >/dev/null 2>&1; then "$CF" tunnel create "$TUN" >/dev/null; fi
  TID="$("$CF" tunnel list -o json 2>/dev/null | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{const t=JSON.parse(s).find(x=>x.name===process.argv[1]);console.log(t?t.id:"")})' "$TUN")"
  [ -n "$TID" ] || die "could not create the Cloudflare tunnel '$TUN'"
  ok "tunnel $TUN ($TID)"
  "$CF" tunnel route dns --overwrite-dns "$TUN" "$DOMAIN" >/dev/null 2>&1 || "$CF" tunnel route dns "$TUN" "$DOMAIN" >/dev/null 2>&1 || warn "DNS route for $DOMAIN not added (maybe it exists already) — check the Cloudflare dashboard"
  ok "DNS $DOMAIN → tunnel"
  CFG="$HOME/.cloudflared/$TUN.yml"
  cat > "$CFG" <<EOF
tunnel: $TID
credentials-file: $HOME/.cloudflared/$TID.json
ingress:
  - hostname: $DOMAIN
    service: http://127.0.0.1:$PORT
  - service: http_status:404
EOF
  pm2 delete "$PM2_NAME-tunnel" >/dev/null 2>&1 || true
  pm2 start "$CF" --name "$PM2_NAME-tunnel" -- tunnel --no-autoupdate --config "$CFG" run >/dev/null
  pm2 save >/dev/null 2>&1 || true
  ok "tunnel running (pm2: $PM2_NAME-tunnel)"
  URL="https://$DOMAIN";;
2)
  step "HTTPS with nginx + Let's Encrypt → https://$DOMAIN"
  can_sudo || die "nginx setup needs sudo rights for $(whoami)"
  have nginx || { info "installing nginx"; $SUDO apt-get update -qq && $SUDO apt-get install -y -qq nginx >/dev/null; }
  have certbot || { info "installing certbot"; $SUDO apt-get install -y -qq certbot python3-certbot-nginx >/dev/null; }
  SITE="/etc/nginx/sites-available/$DOMAIN"
  if [ -e "$SITE" ] && ! grep -q 'TT DevHub' "$SITE"; then die "$SITE already exists and was not made by this installer — not touching it"; fi
  $SUDO tee "$SITE" >/dev/null <<EOF
# TT DevHub ($PM2_NAME) — written by install.sh
server {
  listen 80;
  server_name $DOMAIN;
  client_max_body_size 64m;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_buffering off;
    proxy_read_timeout 300s;
  }
}
EOF
  $SUDO ln -sf "$SITE" "/etc/nginx/sites-enabled/$DOMAIN"
  $SUDO nginx -t >/dev/null 2>&1 || { $SUDO rm -f "/etc/nginx/sites-enabled/$DOMAIN"; die "nginx config test failed — site disabled again, nothing else changed"; }
  $SUDO systemctl reload nginx; ok "nginx site $DOMAIN → 127.0.0.1:$PORT"
  if [ -n "${EMAIL:-}" ]; then CB_MAIL="-m $EMAIL"; else CB_MAIL="--register-unsafely-without-email"; fi
  MYIP="$(curl -fs4 --max-time 5 https://api.ipify.org || true)"; DNSIP="$(getent ahostsv4 "$DOMAIN" 2>/dev/null | awk 'NR==1{print $1}')"
  [ -n "$DNSIP" ] && [ "$DNSIP" = "$MYIP" ] || warn "DNS of $DOMAIN points to '${DNSIP:-nothing}', this server is '${MYIP:-?}'. Add an A-record first, or the certificate step fails."
  if $SUDO certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect $CB_MAIL >/dev/null 2>&1; then
    ok "HTTPS certificate installed (auto-renews)"; URL="https://$DOMAIN"
  else warn "certificate failed (usually DNS not ready). When DNS points here, run:  sudo certbot --nginx -d $DOMAIN"; URL="http://$DOMAIN"; fi;;
*) [ -n "${DOMAIN:-}" ] && info "HTTPS skipped. See docs/01-setup-hub.md §1.6 to connect $DOMAIN later.";;
esac

# ============================================================================
if [ "$VOICE" = y ]; then
  step "Voice typing (Whisper)"
  if python3 -m venv stt/venv >/dev/null 2>&1; then
    info "downloading the speech packages (a few minutes)…"
    if stt/venv/bin/pip install -q --upgrade pip >/dev/null 2>&1 && stt/venv/bin/pip install -q -r stt/requirements.txt >/dev/null 2>&1; then ok "voice ready"; else warn "voice install failed — run later:  stt/venv/bin/pip install -r stt/requirements.txt"; fi
  else warn "python3-venv missing — run  sudo apt install -y python3-venv  then re-run the installer"; fi
fi

# ============================================================================
step "Final check"
curl -fs -o /dev/null "http://127.0.0.1:$PORT/" && ok "portal answers on this server"
if [[ "$URL" == https://* ]]; then
  PUBOK=0; for i in $(seq 1 20); do curl -fs -o /dev/null --max-time 6 "$URL/" && { PUBOK=1; break; }; sleep 3; done
  [ "$PUBOK" = 1 ] && ok "$URL answers" || warn "$URL does not answer yet (DNS can take a few minutes). Try it again shortly."
fi

printf '\n%s╭──────────────────────────────────────────────────────────────╮%s\n' "$G" "$N"
printf '%s│%s  %sTT DevHub is live%s\n' "$G" "$N" "$B" "$N"
printf '%s│%s  Open:      %s%s%s\n' "$G" "$N" "$B" "$URL" "$N"
printf '%s│%s  Admin:     %s\n' "$G" "$N" "$ADMIN"
if [ "${GEN_PW:-0}" = 1 ]; then
  printf '%s│%s  Password:  %s%s%s   %s← shown ONCE. Save it in your password manager.%s\n' "$G" "$N" "$B" "$PASSWORD" "$N" "$Y" "$N"
  printf '%s│%s             (it is also in %s/.env, readable only by you)\n' "$G" "$N" "$DIR"
elif [ "$KEEP_ENV" = 0 ]; then printf '%s│%s  Password:  the one you typed\n' "$G" "$N"; fi
printf '%s│%s  pm2:       %s%s\n' "$G" "$N" "$PM2_NAME" "$([ "${HTTPS:-3}" = 1 ] && echo " + $PM2_NAME-tunnel")"
printf '%s╰──────────────────────────────────────────────────────────────╯%s\n' "$G" "$N"
cat <<EOF

  Next:
    1. Sign in, open  Projects  and add your first project folder.
    2. Team → add developers (docs/03-admin-guide.md).
    3. More servers?  Servers → Add server  gives a one-line command (docs/02-add-servers.md).
  Useful:
    pm2 logs $PM2_NAME          live log
    bash install.sh             re-run any time (keeps your .env)
    ./restart-when-idle.sh      restart without cutting running chats
EOF
