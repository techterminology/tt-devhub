# `docs/img/`: screenshots for the guides

Each `.webp` is a screenshot of the real TT DevHub UI taken from a **demo hub with 100% fictional data**. Examples are team members rahul, aarav, meera, rohan and isha, servers such as web-prod and staging, and `*.example.com`. They never show the live portal.

- Make them again with `node tools/landing-shots/docs-shots.js`. The steps are in [`../../tools/landing-shots/README.md`](../../tools/landing-shots/README.md).
- Names are lowercase with dashes, at most 40 characters (`[a-z0-9-]`). The server serves only names that match this pattern.
- The images are served to signed-in users at `/api/docs/img/<name>.webp`. They are also served on a live public share link.
