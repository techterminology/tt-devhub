#!/usr/bin/env bash
# Build a clean, shareable zip of TT DevHub: only source files (same allow-list as .gitignore), no .env, no data.
#   tools/make-release.sh   →  dist/tt-devhub-<date>.zip  (+ .sha256)
# Runs the secret scan on the unpacked copy and refuses to produce a zip if it fails.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
STAMP=$(date +%Y%m%d-%H%M); NAME="tt-devhub-$STAMP"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/$NAME" dist
if [ -d .git ]; then
  git ls-files -z | xargs -0 -I{} cp --parents {} "$TMP/$NAME/"
else
  cp --parents README.md .env.example .gitignore server.js devhub install-agent.sh restart-when-idle.sh package.json package-lock.json stt/worker.py stt/requirements.txt "$TMP/$NAME/"
  cp -r public brand docs tools "$TMP/$NAME/"
fi
"$ROOT/tools/secret-scan.sh" "$TMP/$NAME"
(cd "$TMP" && zip -qr9 "$ROOT/dist/$NAME.zip" "$NAME")
(cd dist && sha256sum "$NAME.zip" > "$NAME.zip.sha256" && ln -sf "$NAME.zip" tt-devhub-latest.zip)
echo "✓ dist/$NAME.zip ($(du -h "dist/$NAME.zip" | cut -f1))"
