// Builds a fully fictional TT DevHub data set for marketing screenshots — no real people, servers, domains or clients.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const T = '/tmp/claude-1000/demo', P = path.join(T, 'claude/projects'), HUB = path.join(T, 'hub');
fs.rmSync(P, { recursive: true, force: true }); fs.mkdirSync(P, { recursive: true });
const uuid = () => crypto.randomUUID();
const NOW = Date.now(), DAY = 864e5;
const ist = (daysAgo, h, m) => { const d = new Date(NOW - daysAgo * DAY); const base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); return base + (h * 60 + m) * 60e3 - 5.5 * 3600e3; };
const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];
let rnd = 7; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
function session(cwd, title, recs) {
  const id = uuid(), dir = path.join(P, cwd.replace(/[^a-zA-Z0-9]/g, '-')); fs.mkdirSync(dir, { recursive: true });
  const lines = [{ type: 'ai-title', aiTitle: title, sessionId: id }];
  for (const r of recs) lines.push({ ...r, sessionId: id, cwd, uuid: uuid(), gitBranch: 'main', version: '2.1.332' });
  fs.writeFileSync(path.join(dir, id + '.jsonl'), lines.map(l => JSON.stringify(l)).join('\n') + '\n');
  const last = recs[recs.length - 1]; if (last) { const t = new Date(last.timestamp); fs.utimesSync(path.join(dir, id + '.jsonl'), t, t); }
  return id;
}
const U = (t, text) => ({ type: 'user', timestamp: new Date(t).toISOString(), message: { role: 'user', content: text } });
let mid = 0;
const A = (t, blocks, model = MODELS[0], ctx = 52000, out = 900) => ({ type: 'assistant', timestamp: new Date(t).toISOString(),
  message: { id: 'msg_' + (++mid), role: 'assistant', model, content: blocks, usage: { input_tokens: 1800, cache_read_input_tokens: ctx - 1800 - 1200, cache_creation_input_tokens: 1200, output_tokens: out } } });
const tool = (id, name, input) => ({ type: 'tool_use', id, name, input });
const R = (t, id, text, isErr) => ({ type: 'user', timestamp: new Date(t).toISOString(), toolUseResult: { stdout: text }, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: text, is_error: !!isErr }] } });

// ---------- hero session: checkout total fix ----------
const t0 = ist(0, 10, 12);
const heroId = session('/srv/shop-frontend', 'Fix checkout total rounding', [
  U(t0, 'Checkout page par total khotu aave che — ₹199.999 jevu batave che. Fix karo ane tests chalavo.'),
  A(t0 + 4e3, [{ type: 'text', text: "I'll find where the cart total is calculated." }, tool('t1', 'Grep', { pattern: 'calcTotal', path: 'src' })]),
  R(t0 + 6e3, 't1', 'src/cart/total.ts:8:export function calcTotal(items: CartItem[]) {\nsrc/pages/checkout.tsx:41:  const total = calcTotal(cart.items);'),
  A(t0 + 9e3, [tool('t2', 'Read', { file_path: '/srv/shop-frontend/src/cart/total.ts' })]),
  R(t0 + 10e3, 't2', "import type { CartItem } from './types';\n\nexport function calcTotal(items: CartItem[]) {\n  return items.reduce((s, i) => s + i.price * i.qty, 0);\n}"),
  A(t0 + 15e3, [{ type: 'text', text: 'Found it — prices are added as floating-point numbers and never rounded, so ₹66.333 × 3 shows as ₹199.999. I’ll add them up in paise and convert back once.' },
    tool('t3', 'Edit', { file_path: '/srv/shop-frontend/src/cart/total.ts', old_string: '  return items.reduce((s, i) => s + i.price * i.qty, 0);', new_string: '  const paise = items.reduce((s, i) => s + Math.round(i.price * 100) * i.qty, 0);\n  return paise / 100;' })]),
  R(t0 + 17e3, 't3', 'The file /srv/shop-frontend/src/cart/total.ts has been updated.'),
  A(t0 + 19e3, [tool('t4', 'Bash', { command: 'npm test -- cart', description: 'Run the cart tests' })]),
  R(t0 + 31e3, 't4', 'PASS  src/cart/total.test.ts\n  ✓ rounds the total to 2 decimals (3 ms)\n  ✓ handles quantity > 1 (1 ms)\n  ✓ empty cart is ₹0.00 (1 ms)\n\nTests: 6 passed, 6 total'),
  A(t0 + 36e3, [{ type: 'text', text: "Fixed ✅ The checkout total is now always exact to the paisa.\n\n| Cart | Before | After |\n|---|---|---|\n| 3 × ₹66.333 | ₹199.999 | **₹199.99** |\n| 2 × ₹49.995 | ₹99.99000001 | **₹99.98** |\n| Empty cart | ₹0 | **₹0.00** |\n\nAll 6 cart tests pass. Want me to deploy this to **staging**?" }], MODELS[0], 61000, 420),
  U(t0 + 95e3, 'Haa, staging par deploy karo'),
  A(t0 + 99e3, [{ type: 'text', text: 'Building and deploying to staging.' }, tool('t5', 'Bash', { command: 'npm run build && npm run deploy -- --env staging', description: 'Build and deploy to staging' })], MODELS[0], 63000, 120),
]);
// ---------- other sessions + 30 days of usage ----------
const projects = [['/srv/shop-frontend', ['Product page speed','Add coupon field','Fix mobile menu','Wishlist button','Size guide popup','Cart abandonment email','Search filters','Checkout address autocomplete','Lazy-load images','Footer links audit']], ['/srv/billing-api', ['GST report export','Webhook signature check','Refund endpoint','Monthly statement PDF','Rate limit on login','Payment gateway timeout','Duplicate invoice check','Ledger CSV import']],
  ['/srv/seo-site', ['Blog sitemap','Image alt texts','Schema for FAQ','Broken links report','Canonical tags','Internal linking plan','Core Web Vitals fix']], ['/srv/mobile-app', ['Push notification bug','Login with OTP','Splash screen fix','App rating prompt','Offline cart','Deep links for offers','Crash on Android 14']]];
const replies = ['Done — 3 files changed and all tests pass.', 'Added it and checked it in the browser. Screenshot attached.', 'Fixed. The page now loads in 1.2 s instead of 3.8 s.', 'Ready for review — I left notes in the PR description.', 'All 42 pages now have unique meta descriptions.'];
const sessIds = [];
for (let d = 29; d >= 0; d--) {
  const wd = new Date(NOW - d * DAY).getDay(); const n = wd === 0 ? 1 : wd === 6 ? 2 : 4 + Math.floor(rand() * 4);
  for (let k = 0; k < n; k++) {
    const [cwd, titles] = projects[Math.floor(rand() * projects.length)]; const title = titles[Math.floor(rand() * titles.length)] + (d > 3 && rand() < .5 ? " — follow-up" : "");
    const h = 9 + Math.floor(rand() * 10), m = Math.floor(rand() * 60), t = ist(d, h, m); const model = MODELS[rand() < .55 ? 0 : rand() < .8 ? 1 : 2];
    const recs = [U(t, title + ' — please handle it')];
    const steps = 2 + Math.floor(rand() * 4);
    for (let s = 0; s < steps; s++) { const tt = t + (s + 1) * 20e3, tid = 'x' + d + k + s; const nm = ['Read', 'Edit', 'Bash', 'Grep'][s % 4];
      recs.push(A(tt, [tool(tid, nm, nm === 'Bash' ? { command: 'npm test', description: 'Run tests' } : nm === 'Grep' ? { pattern: 'TODO' } : { file_path: cwd + '/src/index.ts', old_string: 'a', new_string: 'b' })], model, 30000 + Math.floor(rand() * 60000), 300 + Math.floor(rand() * 2500)));
      recs.push(R(tt + 3e3, tid, 'ok')); }
    if (rand() < .6) recs.push(U(t + 200e3, 'Thanks, also check mobile view'));
    recs.push(A(t + 240e3, [{ type: 'text', text: replies[Math.floor(rand() * replies.length)] }], model, 40000 + Math.floor(rand() * 90000), 400 + Math.floor(rand() * 1500)));
    sessIds.push(session(cwd, title, recs));
  }
}
// a few sessions active today with nice titles/replies for the list
const listS = [['/srv/seo-site', 'SEO audit — missing meta tags', 'Found 4 pages without meta descriptions. Want me to add them?', 25], ['/srv/billing-api', 'Retry failed invoices', '3 invoices failed today because the gateway token expired — refreshed and re-queued.', 60],
  ['/srv/mobile-app', 'Order tracking screen', 'Live tracking map is in place and tested on Android and iPhone.', 140], ['/srv/shop-frontend', 'Product page speed', 'Page now loads in 1.2 s instead of 3.8 s — images are lazy-loaded.', 220]];
for (const [cwd, title, reply, minsAgo] of listS) { const t = NOW - minsAgo * 60e3; session(cwd, title, [U(t - 300e3, title), A(t, [{ type: 'text', text: reply }], MODELS[1], 45000, 600)]); }
// make the hero session the newest
const heroFile = fs.readdirSync(path.join(P, '-srv-shop-frontend')).map(f => path.join(P, '-srv-shop-frontend', f)).find(f => f.includes(heroId)); const nt = new Date(NOW - 30e3); fs.utimesSync(heroFile, nt, nt);

// ---------- team audit log (30 days) ----------
const team = ['aarav', 'meera', 'rohan', 'isha'], admin = 'rahul';
const audit = [];
for (let d = 29; d >= 0; d--) {
  const wd = new Date(NOW - d * DAY).getDay(); if (wd === 0) continue;
  for (const [i, u] of [admin, ...team].entries()) {
    const n = Math.max(0, Math.round((u === 'isha' ? 2 : u === admin ? 5 : 4 + i) * (0.4 + rand())));
    if (u === 'rohan' && d < 3) continue;
    for (let k = 0; k < n; k++) { const [cwd] = projects[(i + k) % projects.length]; const t = ist(d, 9 + Math.floor(rand() * 10), Math.floor(rand() * 60));
      audit.push({ ts: new Date(t).toISOString(), user: u, action: k % 3 === 0 ? 'run' : 'send', cwd: u === 'isha' ? '/srv/seo-site' : cwd, prompt: 'demo' }); }
    if (n) audit.push({ ts: new Date(ist(d, 9, 5 + i)).toISOString(), user: u, action: 'login', ip: '10.0.0.' + (10 + i) });
  }
}
audit.sort((a, b) => a.ts.localeCompare(b.ts));
fs.writeFileSync(path.join(HUB, 'audit.log'), audit.map(a => JSON.stringify(a)).join('\n') + '\n');

// ---------- daily summaries ----------
const today = new Date(NOW + 5.5 * 3600e3).toISOString().slice(0, 10);
const dg = { headline: 'Fixed checkout totals, re-queued 3 failed invoices and finished the SEO meta audit.',
  highlights: ['shop-frontend: checkout total now exact to the paisa — 6 tests pass, deployed to staging', 'billing-api: 3 failed invoices re-queued after refreshing the gateway token', 'seo-site: 42 pages got unique meta descriptions', 'mobile-app: order tracking screen tested on Android and iPhone'],
  issues: ['Staging deploy is waiting for your approval', 'billing-api: add an alert when the gateway token is about to expire'],
  suggestions: [{ tip: 'Say which page and what result you expect — Claude finishes faster with fewer questions.', before: 'fix karo', after: '/checkout page par total 2 decimal ma batavo (₹199.999 → ₹199.99). Pachhi cart tests chalavo.' },
    { tip: 'One task per message, so each change can be reviewed and rolled back on its own.', before: 'login banavo ane cart pan fix karo', after: 'Pehla: OTP login banavo (/login). Test: khoto OTP nakhvathi error dekhavu joie.' }],
  promptScore: 7, stats: { runs: 9, failed: 0, cost: 0, servers: ['web-prod', 'api-node'], folders: ['/srv/shop-frontend', '/srv/billing-api'] }, at: NOW - 15 * 60e3 };
fs.writeFileSync(path.join(HUB, 'digests.json'), JSON.stringify({ [admin + '|' + today]: dg, ['aarav|' + today]: { ...dg, promptScore: 8 } }));

// ---------- requests ----------
const rq = (id, type, title, body, status, by, minsAgo, comments, project) => ({ id, type, title, body, priority: 'normal', status, by, at: NOW - minsAgo * 60e3, updated: NOW - (minsAgo - 5) * 60e3, lastBy: comments.length ? comments[comments.length - 1].by : by,
  votes: [by], comments: comments.map((c, i) => ({ ...c, at: NOW - (minsAgo - 3 - i) * 60e3 })), seen: {}, context: { page: 'code', server: 'web-prod', ua: '' }, image: false, project });
const proj = (k, cwd, label) => ({ key: k, server: 'web-prod', cwd, label });
fs.writeFileSync(path.join(HUB, 'requests.json'), JSON.stringify([
  rq('r1a2b3', 'feature', 'WhatsApp share button on blog posts', 'Readers ask for an easy way to share posts on WhatsApp.', 'needinfo', 'isha', 42,
    [{ by: 'assistant', ai: true, text: 'Thanks! Two quick questions so this gets built right:\n1. All posts, or only new ones?\n2. Should the message be just the link, or title + link — e.g. “New on our blog: 5 SEO tips → https://…”?' }], proj('seo', '/srv/seo-site', 'seo-site')),
  rq('r4c5d6', 'problem', 'Invoice PDF shows wrong GST number', 'Since yesterday the PDF prints the old GSTIN for branch 2.', 'ready', 'meera', 120,
    [{ by: 'assistant', ai: true, text: 'Clear and reproducible. Likely cause: the PDF template reads the GSTIN from a cached company profile. Suggested fix: read it from the branch record and add a test. Ready for approval.' }], proj('billing', '/srv/billing-api', 'billing-api')),
  rq('r7e8f9', 'improve', 'Faster product images on mobile', 'Product pages feel slow on 4G.', 'done', 'aarav', 1440, [{ by: 'assistant', ai: true, text: 'Built and deployed: images are now resized and lazy-loaded. Mobile load time 3.8 s → 1.2 s.' }], proj('shop', '/srv/shop-frontend', 'shop-frontend')),
  rq('r0a1b2', 'feature', 'Order tracking screen in the app', 'Customers want to see where the delivery is.', 'progress', 'rohan', 300, [{ by: 'assistant', ai: true, text: 'Approved by rahul — Claude is building it now.' }], proj('mobile', '/srv/mobile-app', 'mobile-app')),
], null, 1));
fs.writeFileSync(path.join(T, 'ids.json'), JSON.stringify({ heroId, today }));
console.log('sessions', sessIds.length + 5, 'audit', audit.length, 'hero', heroId);
