# 6. Security and secrets policy

## The rule

**No key, password, token, IP allow-list, customer data or personal data ever goes into the code, the docs, git, a zip, a chat or a ticket.**

- All secrets live only in `.env` and in the hub's data files. Every one of those files is `chmod 600` and git-ignored.
- The code reads secrets from `process.env` or from those files at runtime. Nothing is hard-coded.

## How the repo enforces it

1. **Allow-list `.gitignore`.**
   - The first rule is `/*`, which ignores everything. Only named source files and folders are allowed back in.
   - A new data file (say `billing.json`) can therefore *never* be committed by accident, even with `git add -A`.
   - `.env`, `*.pem`, `*.key` and `node_modules/` are blocked again at every level.
2. **`tools/secret-scan.sh`.** Run it before every commit or push. It fails if any of these is found:
   - forbidden files: `.env`, the user, server, account or push data files, `jobs/`, backups, the venv
   - secret-looking strings: Anthropic keys and OAuth tokens, GitHub tokens, AWS keys, Slack tokens, private keys, Google API keys
   - any value of a `*PASSWORD*`, `*TOKEN*`, `*KEY*`, `*SECRET*` or `*PRIVATE*` entry from the local `.env`, appearing in any tracked file

   The scan prints `file:line` only. It never prints the secret itself.
3. **Pre-commit hook** (each developer, once per clone):
   ```bash
   printf '#!/bin/sh\nexec tools/secret-scan.sh\n' > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
   ```
4. **`tools/make-release.sh`** builds the shareable zip from the same allow-list. It runs the scan on the unpacked copy and refuses to build if the scan fails.

## Built-in protections (runtime)

- Passwords are compared as hashes in constant time. Each server agent has its own token.
- Agents connect out. The agent code download (`/agent/bundle.tgz`) is allowed only for the admin, for a valid agent token, or for a short install window.
- `/about` (the landing page) is public. Everything else needs a sign-in.
  - The landing page shows fictional sample data only.
  - It must not reveal how the portal is built.
- A strict Content-Security-Policy is set. Uploads are stored inside the project in `.devhub-uploads/`, which has its own `.gitignore`.
- Optional `ADMIN_LOCAL_ONLY=true` blocks the admin login from the internet.
- Every action is audited, and sign-ins are recorded with IP and device. Unusual sign-ins send an alert.
- SSH passwords or keys used for **Add server → SSH login** are used once. They are never stored and never logged.

## If a secret leaks

1. **Rotate first, investigate second.**
   - `ADMIN_PASSWORD` / `ADMIN_TOKEN`: change them in `.env`, then `pm2 restart tt-devhub --no-treekill`.
   - Agent token: remove the server in **Servers** and add it again. That issues a new token.
   - Claude account: disconnect it in **Claude accounts**, sign out the session on claude.ai, then connect again.
   - VAPID keys: generate new ones. Users have to allow notifications again.
2. If the secret was committed, removing it in a new commit is **not enough**: it stays in the git history.
   - Rotate the secret.
   - Rewrite the history (`git filter-repo`).
   - Force-push, and ask everyone to re-clone.
3. Check **Activity** and **Sign-ins** for use of the leaked secret.

## Do / don't for developers

- ✅ Read config from `process.env.X`, and add the new key to `.env.example` with a **dummy** value.
- ✅ Use `example.com` and fictional names in docs, tests and screenshots.
- ❌ Don't add a real fallback, such as `process.env.X || 'real-value'`.
- ❌ Don't log request bodies, tokens or `Authorization` headers.
- ❌ Don't copy `~/.claude` credentials between servers. Each server signs in on its own.
