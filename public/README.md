# `public/`: the web app

Everything the browser loads. There is no build step. The files are served as they are by `server.js`.

| File | What it is | Who can load it |
|---|---|---|
| `index.html` | The whole portal: Code chat, Dashboard, Team, Projects, Servers, Docs and more, in one page | Signed-in users (served at `/` and `/app`) |
| `dashboard.js` | Dashboard, usage charts and admin widgets, loaded by `index.html` | Signed-in users only (`/dashboard.js` returns 404 otherwise) |
| `access.js` | Team page: Access matrix, Roles and bulk access changes (admin), loaded by `index.html` | Signed-in users only; its APIs are admin-only |
| `login.html` | Sign-in page | Everyone (served at `/` when not signed in) |
| `landing.html` | Public marketing page | Everyone, at `/about` |
| `landing-img/*.webp` | Screenshots on the landing page. They show **fictional demo data** only. | Everyone |
| `og.png` | Social preview image for `/about` | Everyone |
| `app.html` | An earlier standalone layout of the Code view. It is not served; it is kept for reference. | – |
| `sw.js`, `manifest.webmanifest` | Service worker and manifest for the installable phone app (PWA) and push notifications | Everyone |
| `icon.svg`, `icon-*.png`, `apple-touch-icon.png`, `favicon-32.png` | App icons. The source files are in [`../brand/`](../brand/README.md). | Everyone |
| `vendor/cm-bundle.js/.css` | CodeMirror 5 bundle for the file editor | Signed-in users |

## Rules

- The page must stay **light theme only**.
- Public pages (`login.html`, `landing.html`) must not reveal implementation details: no paths, hostnames, versions or stack names.
- No secrets, keys or real customer data in any file here. Screenshots must use demo data. To make new ones, see [`../tools/landing-shots/`](../tools/landing-shots/README.md).
- After changing `index.html` or `dashboard.js`, raise the `?v=` cache-buster on the `<script src="/dashboard.js?v=…">` (or `access.js`) line.
- Agents on other servers receive some of these files in their bundle. The list is `BUNDLE_FILES` in `server.js`.
