# 3. Admin guide

There is exactly **one admin**, the `ADMIN_USERNAME` from `.env`. Everyone else is a team member that the admin creates.

> All screenshots in these docs use a **demo hub with fictional data** (admin *rahul*, developers *aarav*, *meera*, *rohan*, *isha*, servers *web-prod*, *api-node* …). Your portal looks the same, with your own names.

![Sign-in page: username and password](img/login.webp)
*Sign-in page: username and password*

After you sign in, the **Dashboard** opens. It shows health alerts at the top, then team usage, the daily digest and your own workspace.

![Admin Dashboard: alerts, team activity and usage](img/dashboard.webp)
*Admin Dashboard: alerts, team activity and usage*

## Menu map

| Group | Page | Use it for |
|---|---|---|
| Workspace | Dashboard | Health alerts, team usage, daily digest, your own workspace |
| | Code | Chat with Claude Code on any server and folder |
| | Projects | Projects → server + folders + groups + pinned sessions |
| | Requests | Team asks for fixes and features; AI pre-reviews them |
| Library | Sessions / Files / Archive | Search every session, browse and edit files, restore archived chats |
| People | Team | Access matrix, roles, members: permissions, folder, server and project access |
| | Approvals | Actions waiting for your OK |
| | Sign-ins | Who signed in, from where, new devices, out-of-hours |
| | Activity | Full audit history of every action |
| Operations | Servers | Agents, versions, add or remove servers |
| | Apps & sites | Websites and pm2 apps on every server, uptime monitoring, security scan |
| | Live | Claude processes running right now (stop them here) |
| | Claude accounts | Plans, 5-hour and weekly limits, auto-switch, auto-retry |
| | Settings | Brand and logos, marketing profile, AI review of requests |

The menu is always on the left. On a phone it opens from the ☰ button.

## Team

Go to **Team**, then **Add member**, and fill in:

![Team page: every member with kind, preset, projects and last sign-in](img/team.webp)
*Team page: every member with kind, preset, projects and last sign-in*

**Step by step:**

1. Open **Team** in the menu.
2. Click **Add member** (top right). A panel opens on the right.
3. Fill in the fields below and click **Create**.

![Add member panel: username, password, kind, preset, folders and modes](img/team-add.webp)
*Add member panel: username, password, kind, preset, folders and modes*

The fields:

- **Username and password.** Share the password privately. The member can change it later.
- **Kind:**
  - **Developer** sees Code, Projects, Sessions, Files and the Dashboard.
  - **Marketing** gets a simple Chat in its own workspace folder, guided by the marketing profile in Settings.
- **Permission preset:**

  | Preset | chat | new | rename | archive | stop | search | dashboard | files |
  |---|---|---|---|---|---|---|---|---|
  | readonly | – | – | – | – | – | ✓ | ✓ | – |
  | developer | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ |
  | full | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
  | marketing | ✓ | ✓ | ✓ | ✓ | – | ✓ | – | ✓ |

- **Folders / projects.** A member only sees sessions and files inside the folders of the projects you give them.
- **Permission modes.** These are the Claude Code modes the member may choose:
  - `default` asks before every edit or command.
  - `acceptEdits` edits files freely and asks before commands.
  - `auto` runs freely; use it only for trusted people.
  - `plan` plans only and changes nothing.

To disable a member, use **Disable**. Disabling keeps their history; **Delete** removes the account.

### Access matrix, roles and bulk changes

The **Team** page has three tabs: **Access matrix** (opens first), **Roles** and **Members** (the classic list above).

![Access matrix: members × servers × projects, with each member's role](img/team-access.webp)
*Access matrix: members × servers × projects, with each member's role*

**Access matrix**: one row per member, one column per server and per project.

- The cards at the top warn you about **members with no access** and members who have **a whole home folder**.
- **Role** column: pick a role to apply it at once. Pick **Custom** to detach the role; the member keeps their current permissions.
- **Server cell** (for example `3 folders`): the dots show where each folder comes from. Blue means given directly, purple means from the role, green means from a project. Click the cell to see every folder with its source. From there you can remove a direct or project folder, or add a new one.
- **Project cell**: click to cycle **+** (not in the project) → **✓** member → **★** lead → back to **+**.
- **Bulk changes**: tick several members. A bar appears where you can set a role, add or remove a project, remove all access on a server, or disable or enable them.
- Filter by name, role, server or status (active, disabled or all).

![Click a server cell: every folder the member can use there, and why](img/team-access-cell.webp)
*Click a server cell: every folder the member can use there, and why*

**Roles**: a role bundles these settings:

- account type
- permissions
- Claude modes
- models
- approvals
- optional **folders**

Members in the role get exactly these settings, and you change them all by editing the role once.

![Roles: each role with its permissions, modes, models and members](img/team-roles.webp)
*Roles: each role with its permissions, modes, models and members*

- **New role** offers templates: Read-only, Developer, Senior developer and Marketing / SEO.
- **Folders** in a role go to every member of that role. Write one per line. For other servers, write `server:/path`. A role can never grant `/`.
- When you tick a member in the role panel, their permissions, modes and models are replaced by the role's.
- If you later change one setting by hand for that member, they become **Custom**. They keep their settings but no longer follow the role.
- **Delete role**: members keep their current permissions and become Custom.

Every change here is written to the **Activity** log (`role-create`, `role-update`, `role-delete`, `access-bulk`).

## Approvals

When a member's Claude run wants to do something their mode does not allow, the run pauses. The admin gets a push notification and an entry in **Approvals**. Approve or deny it, and the run continues or stops.

![Approvals: aarav's Claude wants to run a build and deploy command](img/approvals.webp)
*Approvals: aarav's Claude wants to run a build and deploy command*

1. Read **who** asked, the **session** and the exact **command** or file change.
2. **Allow once** runs just this step. **Allow for this session** also allows the same kind of step later in that session.
3. To refuse, type a short reason (Claude reads it) and click **Deny**.
4. Click **Enable browser alerts** once, so you hear about approvals even when the tab is in the background.

## Projects

Projects follow a standard structure: **Project → server + folders → groups → sessions**.

![Projects: each card shows the key, server, folder, sessions today and members](img/projects.webp)
*Projects: each card shows the key, server, folder, sessions today and members*

**Create a project:**

1. Open **Projects** and click **New project**.
2. Enter the name and a short key (e.g. `SHOP`), pick the server and the folder(s).
3. Add the members and, if you like, groups such as *Backend* or *Bugs*.
4. Click **Save**. Members see it at once.

![New project panel](img/project-new.webp)
*New project panel*

- Each project has a short key (e.g. `SHOP`), a server, one or more folders, members and groups (e.g. *Backend*, *Bugs*).
- Sessions started in a project folder belong to that project automatically. Members can pin a session, move it into a group or mark it private.
- Archive a project when it is finished. Its sessions stay searchable.

## Claude accounts

This page shows every connected Claude plan with its **5-hour** and **weekly** usage, history charts and switch events.

![Claude accounts: usage per plan, limits and auto-switch](img/accounts.webp)
*Claude accounts: usage per plan, limits and auto-switch*

- **Connect account** signs in to a Claude plan through the browser (OAuth). No API key is needed, and the token is stored only on the hub, in a `chmod 600` file.
- **Auto-switch:**
  - When the active account reaches the switch level (default **98 %**), new work moves to the account with the most room.
  - Running jobs are not interrupted.
- **Auto-retry:**
  - If a run fails (limit reached, network, or a server restart), the hub retries it later by itself, up to the configured number of attempts.
  - Queued messages are never dropped. If someone sends a new message while a retry is waiting, it is added to that run.

## Requests

Team members describe a problem or idea, typed or by voice, with screenshots.

![Requests: each request with status, priority and the AI summary](img/requests.webp)
*Requests: each request with status, priority and the AI summary*

- With **AI review** on (in Settings), Claude asks the member any missing questions, then writes a clean summary with a priority and an effort estimate.
- When it is ready, you can approve it and start the build in one click. The requester is notified at every step.

## Daily digest

Every evening at 20:30 IST, the hub writes a digest for each person:

- what they worked on
- highlights
- prompt-improvement tips

It appears on the Dashboard. The admin can also generate one on demand.

## Sessions, Files and Archive

- **Sessions** lists every Claude Code session on the selected server. Search by text, filter by person or project, and open any of them.

![Sessions: search and filter every chat](img/sessions.webp)
*Sessions: search and filter every chat*

- **Files** is a file browser for the server. Click a folder on the left, open a file and edit it; **Save** writes it back. Members only see their project folders.

![Files: browsing /srv/shop-frontend and opening src/lib/cart.ts](img/files.webp)
*Files: browsing /srv/shop-frontend and opening src/lib/cart.ts*

- **Archive** keeps chats that were archived. Restore one with one click.

## Security monitoring

**Apps & sites** checks every server for suspicious processes:

- programs running from `/tmp` or from memory
- deleted binaries
- database users spawning shells

A finding shows the server, the user, the command and the time.

![Apps & sites: websites, pm2 apps, uptime and the security scan](img/apps.webp)
*Apps & sites: websites, pm2 apps, uptime and the security scan*

Some findings are false alarms. A typical one is "program file was deleted" under `node_modules` after a `pnpm install` or `prisma generate` on a running app. Restart that app and the finding goes away. Investigate everything else.

## Sign-in alerts

![Sign-ins: who signed in, from which city and device; failed attempts in red](img/signins.webp)
*Sign-ins: who signed in, from which city and device; failed attempts in red*


The admin gets a push notification when a member signs in outside office hours or from a new device. To allow the admin login only from localhost or Tailscale, set `ADMIN_LOCAL_ONLY=true` in `.env`.

## Activity

Every action is logged: sessions started, files saved, approvals, user changes, shares. Filter by person or action.

![Activity: the full audit history](img/activity.webp)
*Activity: the full audit history*

## Settings

Set the brand name and logos, the marketing profile (brand voice for marketing users) and whether Claude pre-reviews Requests.

![Settings: brand, marketing profile and AI review](img/settings.webp)
*Settings: brand, marketing profile and AI review*

## Docs and the public link

The **Docs** page shows these guides inside the portal. On the left, the admin can:

1. **Download zip**: the source code package (no `.env`, no data, secret-scanned).
2. **Create public link**: type who it is for, pick how many days, click **Create public link**. Anyone with that link can read the docs (with these screenshots) and download the zip, without signing in, until it expires.
3. **Copy link** to share it, **Turn off** to stop it at once.

![Docs page with the zip and a public link for a new developer](img/docs.webp)
*Docs page with the zip and a public link for a new developer*
