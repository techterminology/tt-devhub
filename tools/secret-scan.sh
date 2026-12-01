#!/usr/bin/env bash
# TT DevHub secret scan — fails (exit 1) if anything that looks like a secret is in the files git would commit.
#   tools/secret-scan.sh            scan the files tracked / staged in git
#   tools/secret-scan.sh <dir>      scan every file in a folder (e.g. an unpacked release zip)
# Also checks that no value from the local .env appears in the code. Prints file:line only, never the secret.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [ $# -gt 0 ]; then
  BASE="$(cd "$1" && pwd)"; mapfile -t FILES < <(cd "$BASE" && find . -type f ! -path './.git/*' | sed 's#^\./##')
else
  BASE="$ROOT"; mapfile -t FILES < <(cd "$ROOT" && { git ls-files; git diff --cached --name-only; } | sort -u)
fi
bad=0
say() { echo "✗ $1"; bad=1; }
# 1. files that must never be shipped
for f in "${FILES[@]}"; do
  case "$f" in
    .env|*/.env|.env.*|*.pem|*.key|users.json|servers.json|settings.json|push.json|claude-*.json|requests.json|projects.json|notes.json|activity.json|monitor.json|audit.log|.cache.json|digests.json|jobs/*|requests-img/*|backup-*|stt/venv/*|node_modules/*)
      [ "$f" = ".env.example" ] || say "forbidden file: $f";;
  esac
done
# 2. secret-looking strings
PAT='sk-ant-(api|oat|admin)[0-9]{2}-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----(\s*$|\\n|[A-Za-z0-9+/=]{20})|AIza[0-9A-Za-z_-]{35}'
for f in "${FILES[@]}"; do
  [ -f "$BASE/$f" ] || continue
  grep -IqE "$PAT" "$BASE/$f" 2>/dev/null && grep -InoE "$PAT" "$BASE/$f" | cut -d: -f1 | while read -r n; do echo "✗ secret-like string: $f:$n"; done && bad=1
done
# 3. values of the local .env must not appear in code
if [ -f "$ROOT/.env" ]; then
  while IFS='=' read -r k v; do
    case "$k" in ''|\#*) continue;; esac
    case "$k" in *PASSWORD*|*TOKEN*|*PRIVATE*|*SECRET*|*KEY*) ;; *) continue;; esac
    v="${v%\"}"; v="${v#\"}"; [ ${#v} -ge 8 ] || continue
    for f in "${FILES[@]}"; do [ -f "$BASE/$f" ] && grep -qF -- "$v" "$BASE/$f" 2>/dev/null && say "value of $k found in $f"; done
  done < "$ROOT/.env"
fi
if [ "$bad" = 0 ]; then echo "✓ secret scan clean (${#FILES[@]} files)"; else echo "Secret scan FAILED — fix the lines above before committing/sharing."; exit 1; fi
