# `docs/`: the guides

The same files are shown in three places:

1. On GitHub.
2. Inside the portal, on the **Docs** page. Team members see the team guide; the admin sees all of them.
3. On the public share link: a docs site with a sidebar, search and the zip download. The admin creates it in **Docs → Public link**.

| # | File | For | Read it when |
|---|---|---|---|
| – | [`../README.md`](../README.md) | everyone | First: what TT DevHub is, and the one-command install |
| 1 | [`01-setup-hub.md`](01-setup-hub.md) | installer | Setting up the hub (`install.sh`, or by hand) |
| 2 | [`02-add-servers.md`](02-add-servers.md) | admin | Connecting more servers |
| 3 | [`03-admin-guide.md`](03-admin-guide.md) | admin | Using every admin screen |
| 4 | [`04-team-guide.md`](04-team-guide.md) | developers, marketing | Day 1 onboarding |
| 5 | [`05-operations.md`](05-operations.md) | admin, DevOps | Updates, restarts, logs, troubleshooting |
| 6 | [`06-security.md`](06-security.md) | everyone touching code | Secrets policy |
| 7 | [`07-architecture.md`](07-architecture.md) | developers | Changing the code |

## Writing rules

- Use plain Markdown: headings, lists, tables, code blocks, `> notes` and images. The portal has its own small renderer, so avoid raw HTML.
- Images go in [`img/`](img/README.md) as `.webp`, written `![caption](img/name.webp)`, with `*caption*` on the next line.
- Link to another guide with `[text](05-operations.md#section-name)`. The docs site turns these into in-page links.
- Never put real hostnames, IPs, usernames, paths or secrets in a guide. Use `devhub.yourcompany.com`, `owner` and demo names.
