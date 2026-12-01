Landing-page screenshots = the real TT DevHub UI with 100% fictional data (team rahul/aarav/meera/rohan/isha,
servers web-prod/api-node/store-db/staging/seo-site, *.example.com). Never screenshot the live portal for marketing.
1. Demo hub in /tmp/claude-1000/demo/hub (copy server.js + public/, .env: PORT=5397, ADMIN_USERNAME=rahul, CLAUDE_DIR=/tmp/claude-1000/demo/claude, SERVER_NAME=web-prod, CLAUDE_BIN=/bin/true)
2. Create users aarav/meera/rohan (developer) + isha (marketing) via /api/users, stop hub, `node gen.js`, start hub
3. `node shots.js` → public/landing-img/*.webp (apps/monitor/accounts/servers/processes are mocked in the browser so nothing real from this machine shows up)
4. `node docs-shots.js` → docs/img/*.webp (step-by-step screenshots used in docs/*.md, the portal Docs page and the public share link). Also put a demo shop-frontend project under the demo srv folder and fictional sign-ins in the demo activity.json first.
   Shared mocks live in common.js.
