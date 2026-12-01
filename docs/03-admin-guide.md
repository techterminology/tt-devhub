# 3. Admin guide

There is exactly **one admin**, the `ADMIN_USERNAME` from `.env`. Everyone else is a team member that the admin creates.

## Menu map

| Group | Page | Use it for |
|---|---|---|
| Workspace | Dashboard | Health alerts, team usage, daily digest, your own workspace |
| | Code | Chat with Claude Code on any server and folder |
| | Projects | Projects → server + folders + groups + pinned sessions |
| | Requests | Team asks for fixes and features; AI pre-reviews them |
| Library | Sessions / Files / Archive | Search every session, browse and edit files, restore archived chats |
| People | Team | Create users, permissions, folder and project access |
| | Approvals | Actions waiting for your OK |
| | Sign-ins | Who signed in, from where, new devices, out-of-hours |
| | Activity | Full audit history of every action |
| Operations | Servers | Agents, versions, add or remove servers |
| | Apps & sites | Websites and pm2 apps on every server, uptime monitoring, security scan |
| | Live | Claude processes running right now (stop them here) |
| | Claude accounts | Plans, 5-hour and weekly limits, auto-switch, auto-retry |
| | Settings | Brand and logos, marketing profile, AI review of requests |

## Team

Go to **Team**, then **Add member**, and fill in:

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

## Approvals

When a member's Claude run wants to do something their mode does not allow, the run pauses. The admin gets a push notification and an entry in **Approvals**. Approve or deny it, and the run continues or stops.

## Projects

Projects follow a standard structure: **Project → server + folders → groups → sessions**.

- Each project has a short key (e.g. `SHOP`), a server, one or more folders, members and groups (e.g. *Backend*, *Bugs*).
- Sessions started in a project folder belong to that project automatically. Members can pin a session, move it into a group or mark it private.
- Archive a project when it is finished. Its sessions stay searchable.

## Claude accounts

This page shows every connected Claude plan with its **5-hour** and **weekly** usage, history charts and switch events.

- **Connect account** signs in to a Claude plan through the browser (OAuth). No API key is needed, and the token is stored only on the hub, in a `chmod 600` file.
- **Auto-switch:**
  - When the active account reaches the switch level (default **98 %**), new work moves to the account with the most room.
  - Running jobs are not interrupted.
- **Auto-retry:**
  - If a run fails (limit reached, network, or a server restart), the hub retries it later by itself, up to the configured number of attempts.
  - Queued messages are never dropped. If someone sends a new message while a retry is waiting, it is added to that run.

## Requests

Team members describe a problem or idea, typed or by voice, with screenshots.

- With **AI review** on (in Settings), Claude asks the member any missing questions, then writes a clean summary with a priority and an effort estimate.
- When it is ready, you can approve it and start the build in one click. The requester is notified at every step.

## Daily digest

Every evening at 20:30 IST, the hub writes a digest for each person:

- what they worked on
- highlights
- prompt-improvement tips

It appears on the Dashboard. The admin can also generate one on demand.

## Security monitoring

**Apps & sites** checks every server for suspicious processes:

- programs running from `/tmp` or from memory
- deleted binaries
- database users spawning shells

A finding shows the server, the user, the command and the time.

Some findings are false alarms. A typical one is "program file was deleted" under `node_modules` after a `pnpm install` or `prisma generate` on a running app. Restart that app and the finding goes away. Investigate everything else.

## Sign-in alerts

The admin gets a push notification when a member signs in outside office hours or from a new device. To allow the admin login only from localhost or Tailscale, set `ADMIN_LOCAL_ONLY=true` in `.env`.
