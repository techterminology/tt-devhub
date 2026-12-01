#!/usr/bin/env bash
# TT DevHub agent installer — run on each server whose Claude Code sessions you want in the hub.
#   curl -fsSL __HUB_URL__/agent/install.sh | bash -s -- --name <server-name> --token <token-from-hub>
# Installs into ~/tt-devhub, keeps an existing .env, runs under pm2 as "tt-devhub".
# The agent connects OUT to the hub over HTTPS: no Tailscale, no open port, no firewall change needed.
# (--direct skips that and expects the hub to reach this server itself, e.g. over Tailscale.)
set -euo pipefail
HUB="__HUB_URL__"; NAME=""; TOKEN=""; PORT="5393"; DIRECT=0
while [ $# -gt 0 ]; do case "$1" in
  --name) NAME="$2"; shift 2;; --token) TOKEN="$2"; shift 2;; --hub) HUB="$2"; shift 2;; --port) PORT="$2"; shift 2;; --direct) DIRECT=1; shift;;
  *) echo "unknown option $1"; exit 1;; esac; done
[ -n "$NAME" ] && [ -n "$TOKEN" ] || { echo "usage: install.sh --name <server-name> --token <token>"; exit 1; }

[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1 || true
command -v node >/dev/null || { echo "✗ Node.js 18+ is required (not found)"; exit 1; }
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 18 ] || { echo "✗ Node.js 18+ is required (found $(node -v))"; exit 1; }
CLAUDE_BIN=$(command -v claude || true)
[ -n "$CLAUDE_BIN" ] || for f in "$HOME/.local/bin/claude" "$HOME/.claude/local/claude" /usr/local/bin/claude; do [ -x "$f" ] && CLAUDE_BIN="$f" && break; done
[ -n "$CLAUDE_BIN" ] || echo "! claude CLI not found in PATH — sessions will be listed, but running/continuing from the hub needs it"

DIR="$HOME/tt-devhub"; mkdir -p "$DIR"
echo "→ downloading agent from $HUB"
curl -fsSL -H "Authorization: Bearer $TOKEN" -H "X-Server-Name: $NAME" "$HUB/agent/bundle.tgz" | tar -xzf - -C "$DIR"
chmod 755 "$DIR/devhub"

TS_IP=$(tailscale ip -4 2>/dev/null | head -1 || true)
if [ ! -f "$DIR/.env" ]; then
  HOSTS="127.0.0.1"; [ -n "$TS_IP" ] && HOSTS="$TS_IP,127.0.0.1"
  {
    echo "ADMIN_PASSWORD=$(head -c 24 /dev/urandom | base64 | tr -d '/+=' | cut -c1-18)"
    echo "ADMIN_TOKEN=$TOKEN"
    echo "SERVER_NAME=$NAME"
    echo "HOST=$HOSTS"
    echo "PORT=$PORT"
    [ -n "$CLAUDE_BIN" ] && echo "CLAUDE_BIN=$CLAUDE_BIN"
    [ "$DIRECT" = 1 ] || echo "HUB_URL=$HUB"
  } > "$DIR/.env"
  chmod 600 "$DIR/.env"
else
  sed -i "s/^ADMIN_TOKEN=.*/ADMIN_TOKEN=$TOKEN/; s/^SERVER_NAME=.*/SERVER_NAME=$NAME/" "$DIR/.env"
  grep -q '^SERVER_NAME=' "$DIR/.env" || echo "SERVER_NAME=$NAME" >> "$DIR/.env"
  sed -i '/^HUB_URL=/d' "$DIR/.env"; [ "$DIRECT" = 1 ] || echo "HUB_URL=$HUB" >> "$DIR/.env"
  if [ -n "$CLAUDE_BIN" ]; then sed -i '/^CLAUDE_BIN=/d' "$DIR/.env"; echo "CLAUDE_BIN=$CLAUDE_BIN" >> "$DIR/.env"; fi
  echo "→ kept existing $DIR/.env (token and name updated)"
fi
PORT=$(grep '^PORT=' "$DIR/.env" | cut -d= -f2)

command -v pm2 >/dev/null || { echo "→ installing pm2"; npm install -g pm2 >/dev/null; }
pm2 delete tt-devhub >/dev/null 2>&1 || true
pm2 start "$DIR/server.js" --name tt-devhub --cwd "$DIR" --no-treekill >/dev/null
pm2 save >/dev/null
for i in $(seq 1 20); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 1; done

echo
if [ "$DIRECT" = 1 ]; then
  echo "✓ TT DevHub agent \"$NAME\" is running (pm2: tt-devhub), direct mode"
  if [ -n "$TS_IP" ]; then echo "  Paste this URL into the hub (Servers → $NAME):  http://$TS_IP:$PORT"
  else echo "  ! Tailscale not found — direct mode needs the hub to reach this server. Re-run without --direct."; fi
else
  for i in $(seq 1 20); do pm2 logs tt-devhub --lines 20 --nostream 2>/dev/null | grep -q "relay\] connected" && break; sleep 1; done
  if pm2 logs tt-devhub --lines 20 --nostream 2>/dev/null | grep -q "relay\] connected"; then
    echo "✓ TT DevHub agent \"$NAME\" is connected to $HUB — it now shows as online in the hub (Servers)."
  else
    echo "! Agent started but has not reached $HUB yet. Check: pm2 logs tt-devhub"
    echo "  (this server needs outbound HTTPS to $HUB)"
  fi
fi
