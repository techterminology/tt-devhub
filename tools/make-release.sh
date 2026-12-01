#!/usr/bin/env bash
# Build a clean, shareable zip of TT DevHub: only source files (same allow-list as .gitignore), no .env, no data.
#   tools/make-release.sh   →  dist/tt-devhub-<date>.zip  (+ .sha256)
# Runs the secret scan on the unpacked copy and refuses to produce a zip if it fails.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
STAMP=$(date +%Y%m%d-%H%M); NAME="tt-devhub-$STAMP"; TOP="tt-devhub"   # zip unpacks to ./tt-devhub/
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/$TOP" dist
if [ -d .git ]; then
  git ls-files -z | xargs -0 -I{} cp --parents {} "$TMP/$TOP/"
else
  cp --parents README.md LICENSE .env.example .gitignore server.js devhub install.sh install-agent.sh restart-when-idle.sh package.json package-lock.json stt/worker.py stt/requirements.txt stt/README.md "$TMP/$TOP/"
  cp -r public brand docs tools "$TMP/$TOP/"
fi
"$ROOT/tools/secret-scan.sh" "$TMP/$TOP"
(cd "$TMP" && zip -qr9 "$ROOT/dist/$NAME.zip" "$TOP")
(cd dist && sha256sum "$NAME.zip" > "$NAME.zip.sha256" && ln -sf "$NAME.zip" tt-devhub-latest.zip)
echo "✓ dist/$NAME.zip ($(du -h "dist/$NAME.zip" | cut -f1))  →  unzip it, cd tt-devhub, bash install.sh"
