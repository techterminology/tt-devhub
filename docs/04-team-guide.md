# 4. Team guide: onboarding

Welcome! TT DevHub lets you work with **Claude Code** (an AI developer) on our servers, from a laptop or a phone. Read this once; it takes 10 minutes.

> The screenshots use a demo portal with fictional people and projects. Yours looks the same.

## Day 1 checklist

1. Open the portal link the admin gave you and sign in with your username and password.
2. **Phone:** open the link in Safari (iPhone) or Chrome (Android). Choose **Share → Add to Home Screen** (iPhone) or **⋮ → Install app** (Android). The portal then works like an app.
3. Allow **notifications** so you hear when Claude finishes or needs you.
4. Allow the **microphone** the first time you tap 🎤.
5. Open **Projects** and look at the projects you were given. You only see the projects and folders the admin gave you.
6. Send your first message (see below) and read the answer.

![Step 1: sign in with the username and password the admin gave you](img/login.webp)
*Step 1: sign in with the username and password the admin gave you*

After you sign in you land on **your workspace**:

![A developer's Dashboard: my sessions, next steps, notes and digest](img/dev-workspace.webp)
*A developer's Dashboard: my sessions, next steps, notes and digest*

## The Code page

1. **Pick the server and project** at the top. Each browser tab remembers its own server, so you can keep two servers open in two tabs.
2. Start a **new session**, or continue an old one from the list. Sessions are grouped by project, and you can **pin** the ones you use daily.
3. Type your request and press **Enter** to send. **Shift+Enter** starts a new line.
4. Claude works step by step. It reads files, edits code and runs commands, and you see every step live.
5. **While Claude is working** you can still type. Your message is **queued** and sent as soon as Claude is free. Nothing is lost, even if the portal restarts.
6. **Stop** ends the current run.

**Step 1: the session list.** Pick the server at the top, then open a session or click **New**.

![Code page: sessions grouped by project, pinned ones on top](img/code-list.webp)
*Code page: sessions grouped by project, pinned ones on top*

**Step 2: chat.** Each step Claude takes (read a file, edit, run a command) appears as a line you can open. When Claude needs your OK, a card appears with **Allow** and **Deny**.

![A chat: Claude fixed the checkout total and asks before deploying](img/code-chat.webp)
*A chat: Claude fixed the checkout total and asks before deploying*

**Projects** shows only the projects you were given:

![Projects you can work in](img/projects.webp)
*Projects you can work in*

### Files and images

You can attach files in three ways:

- Click 📎.
- Drag and drop files onto the chat.
- Paste a screenshot with **Ctrl+V**.

What you can attach:

- **Images**, such as screenshots of a bug. Claude sees them directly.
- **Documents and any other file** (PDF, CSV, logs, zip). They are saved into the project, and Claude opens them.
- Up to about 60 MB per message.

### Voice 🎤

- Tap 🎤 and speak in **Gujarati, Hindi, English or a mix**. It stops by itself when you pause. On a phone you can also **hold** 🎤 to talk.
- You see the text while you speak. Check it, then send.
- Audio is transcribed on our own server; it is not sent to any outside service.

**On the phone** the same portal fits the screen. Add it to the Home Screen and it opens like an app:

| Session list | Chat | Typing with the mic |
|---|---|---|
| ![Phone list](img/phone-list.webp) | ![Phone chat](img/phone-chat.webp) | ![Phone voice](img/phone-voice.webp) |

### Permission modes

What Claude may do without asking depends on the mode the admin allowed you:

| Mode | Meaning |
|---|---|
| default | Asks before every file change or command |
| acceptEdits | Changes files freely, asks before commands |
| plan | Only makes a plan, changes nothing. Good for "how would you do X?" |
| auto | Runs freely. Only if the admin allowed it. |

If Claude needs something your mode doesn't allow, the run waits for the **admin's approval**.

## Writing good prompts (the prompt coach)

When your message is short or unclear, the **prompt coach** asks *"Did you mean this?"* and suggests a clearer version. You can:

- **Send this version**, or
- **Edit it**, or
- **Send mine**.

You can switch the automatic check off in the card; the ✨ button still checks a prompt on demand.

![The prompt coach turns "checkout total is wrong fix it" into a clear request](img/code-coach.webp)
*The prompt coach turns "checkout total is wrong fix it" into a clear request*

A good prompt has **what, where, the expected result and how to check it**:

> ❌ "checkout fix karo"
>
> ✅ "On the shop site, the checkout page shows the wrong total when a coupon is applied (₹500 cart, 10 % coupon shows ₹500 instead of ₹450). Fix it in `src/cart/total.ts`, add a test for coupons and run the tests."

Tips:

- One task per message. Split big work into steps.
- Mention the **file, page or URL** if you know it, and paste the **exact error** text.
- Say how to verify: "run the tests", "open /checkout and check".
- For anything risky (database, production deploy), ask for a **plan first** (`plan` mode).
- Never paste passwords, API keys or customer data into the chat.

## Dashboard: My workspace

Your dashboard shows:

- what you worked on today and recently
- open sessions waiting for you
- **suggested next steps**
- your **personal notes** (private to you)
- the **daily digest**, written every evening with highlights and tips to improve your prompts

## Requests

Need something from the admin, such as a bug fix, a new feature or access? Go to **Requests**, then **New**, and describe it by typing or by voice, with screenshots.


![New request panel: title, details, screenshots, voice](img/request-new.webp)
*New request panel: title, details, screenshots, voice*
- An AI assistant may ask a few questions so the request is complete.
- You are notified when the admin replies, approves it or the build finishes.

### Files

If the admin gave you **Files**, you can browse your project folders, open a file and edit it.

![Files: open a file and edit it](img/files.webp)
*Files: open a file and edit it*

## Rules

- Work only in your projects. Don't try to reach other folders or servers.
- Do not paste secrets (passwords, keys, tokens, client data) into chats, requests or notes.
- Don't share your login. Each sign-in is logged with device and location, and new devices alert the admin.
- If something looks wrong, such as Claude doing something unexpected, press **Stop** and raise a **Request**.
