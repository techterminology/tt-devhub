# `tools/`: maintenance scripts

| Script | When to use it |
|---|---|
| `make-release.sh` | Builds the shareable zip: `dist/tt-devhub-<date>.zip`, plus `.sha256` and the link `tt-devhub-latest.zip`. It contains only the files git tracks. It unpacks into `tt-devhub/` and runs the secret scan first. The portal's **Docs → Build zip** button runs this too. |
| `secret-scan.sh` | Fails if anything that looks like a key, token, password or private key is in the files to be committed. It also fails if any value from your local `.env` appears in the code. It prints file:line only, never the secret. It is installed as the git **pre-commit hook**. Run it by hand before every push or zip: `tools/secret-scan.sh`. Add a folder argument to scan an unpacked zip. |
| [`landing-shots/`](landing-shots/README.md) | Playwright scripts that take the landing-page and docs screenshots from a **demo hub with fictional data**. They never use the live portal. |

Install the pre-commit hook once per clone:

```bash
printf '#!/bin/sh\nexec tools/secret-scan.sh\n' > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
```
