#!/bin/bash
# Restart the TT DevHub hub once the given Claude run (pid) has finished — so the person chatting through the
# portal still receives that run's final answer. Then also wait (max 15 min) until no Claude run started by the hub
# is still going (e.g. a queued message that began right after), and restart WITHOUT pm2's tree-kill, so running
# Claude processes are never killed by a restart (they are re-attached by the new hub).
# Started by pm2 as a one-shot ("tt-devhub-restart"); removes itself when done.
DIR="$(cd "$(dirname "$0")" && pwd)"
WAIT_PID="${1:-$(cat "$DIR/restart.wait" 2>/dev/null)}"
if [ -n "$WAIT_PID" ]; then
  while kill -0 "$WAIT_PID" 2>/dev/null; do sleep 2; done
fi
HUB=$(pm2 pid tt-devhub)
for i in $(seq 1 300); do
  [ -n "$HUB" ] && pgrep -P "$HUB" -f claude >/dev/null 2>&1 || break
  sleep 3
done
sleep 3
pm2 restart tt-devhub --no-treekill
pm2 save >/dev/null 2>&1
echo "$(date) restarted tt-devhub (waited for ${WAIT_PID:-hub children}, no-treekill)" >> "$DIR/restart.log"
pm2 delete tt-devhub-restart
