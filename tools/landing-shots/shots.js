// Real TT DevHub UI, fictional data → marketing screenshots (webp) for the landing page.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const T = '/tmp/claude-1000/demo', B = 'http://127.0.0.1:5397', OUT = path.join(__dirname, '..', '..', 'public', 'landing-img');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(T + '/png', { recursive: true });
const { heroId } = JSON.parse(fs.readFileSync(T + '/ids.json', 'utf8'));
const NOW = Date.now(), H = 3600e3;
const SERVERS = ['web-prod', 'api-node', 'store-db', 'staging', 'seo-site'];
const spark = (base, n = 60) => Array.from({ length: n }, (_, i) => Math.round(base + Math.sin(i / 4) * base * .25 + (i % 7) * 3));
const site = (host, app, ms, up = 'up', code = 200) => ({ host, url: 'https://' + host + '/', app, state: up, since: NOW - 9 * 864e5, code, ms, err: up === 'down' ? 'timeout' : null, at: NOW - 40e3, up24: up === 'down' ? 96.4 : 100, avg: ms, spark: spark(ms), ssl: { days: 74, issuer: "Let's Encrypt" } });
const FIX = {
  '/api/servers': SERVERS.map((n, i) => ({ name: n, ok: n !== 'staging' || true, local: i === 0, sessions: [128, 64, 21, 17, 38][i], live: [2, 1, 0, 1, 0][i], procs: [3, 1, 0, 1, 1][i], version: 'x', url: null })),
  '/api/processes': [],
  '/api/apps': { server: 'web-prod', host: 'web-prod-01', at: NOW, load: [1.2, 1.1, 0.9], cpus: 8, mem: { total: 32e9, free: 13e9 }, disk: { total: 500e9, free: 210e9 }, uptime: 41 * 864e5, pm2: true, docker: true, apps: [
    { kind: 'pm2', id: '1', name: 'shop-frontend', status: 'online', pid: 4211, cpu: 3.2, mem: 312e6, uptime: NOW - 6 * 864e5, restarts: 0, cwd: '/srv/shop-frontend', script: '', ports: [3000], urls: [{ url: 'https://shop.example.com/', via: 'nginx', up: true }], tunnel: false, serves: [], self: false },
    { kind: 'pm2', id: '2', name: 'billing-api', status: 'online', pid: 4388, cpu: 1.4, mem: 188e6, uptime: NOW - 6 * 864e5, restarts: 1, cwd: '/srv/billing-api', script: '', ports: [4000], urls: [{ url: 'https://api.example.com/', via: 'nginx', up: true }], tunnel: false, serves: [], self: false },
    { kind: 'docker', id: 'a1', name: 'erp-web', status: 'online', pid: null, cpu: 6.1, mem: 1.4e9, uptime: NOW - 20 * 864e5, restarts: 0, cwd: '', script: '', ports: [8069], urls: [{ url: 'https://erp.example.com/', via: 'nginx (docker)', up: true }], tunnel: false, serves: [], self: false },
    { kind: 'docker', id: 'a2', name: 'erp-db', status: 'online', pid: null, cpu: 2.3, mem: 2.1e9, uptime: NOW - 20 * 864e5, restarts: 0, cwd: '', script: '', ports: [], urls: [], tunnel: false, serves: [], self: false },
    { kind: 'systemd', id: 'blog.service', name: 'blog', status: 'online', pid: 912, cpu: 0.4, mem: 96e6, uptime: NOW - 30 * 864e5, restarts: 0, cwd: '/srv/seo-site', script: '', ports: [8080], urls: [{ url: 'https://blog.example.com/', via: 'nginx', up: true }], tunnel: false, serves: [], self: false },
    { kind: 'pm2', id: '3', name: 'queue-worker', status: 'online', pid: 5120, cpu: 0.9, mem: 120e6, uptime: NOW - 2 * H, restarts: 3, cwd: '/srv/billing-api', script: '', ports: [], urls: [], tunnel: false, serves: [], self: false }], dead: [] },
  '/api/monitor': { server: 'web-prod', at: NOW, host: Array.from({ length: 120 }, (_, i) => [NOW - (120 - i) * 60e3, 18 + Math.round(10 * Math.sin(i / 9)) + (i % 5), 58 + (i % 4), 1.1]), hostNow: [NOW, 22, 59, 1.1], cpus: 8,
    sites: Object.fromEntries([site('shop.example.com', 'shop-frontend', 182), site('api.example.com', 'billing-api', 95), site('erp.example.com', 'erp-web', 240), site('blog.example.com', 'blog', 130), site('status.example.com', null, 0, 'down', 0)].map(s => [s.host, s])),
    events: [{ ts: NOW - 35 * 60e3, type: 'app-restart', msg: 'queue-worker restarted by itself (restart #3)' }, { ts: NOW - 3 * H, type: 'site-down', msg: 'status.example.com is down (timeout)' }, { ts: NOW - 26 * H, type: 'site-up', msg: 'erp.example.com is back up (200) after 2 min' }], security: { findings: [], at: NOW } },
  '/api/claude-accounts': { accounts: [{ id: 'a1', name: 'Office Max', email: 'dev@example.com', plan: 'max', last4: '9f2a', addedAt: NOW - 40 * 864e5 }, { id: 'a2', name: 'Office Max 2', email: 'dev2@example.com', plan: 'max', last4: 'c71e', addedAt: NOW - 3 * 864e5 }],
    servers: SERVERS.slice(0, 4).map((s, i) => ({ server: s, version: '2.1.332', status: { ok: true, loggedIn: true, email: 'dev@example.com', plan: 'max', expires: new Date(NOW + 300 * 864e5).toISOString() }, using: null, lastLimit: null,
      auto: true, poolSize: 2, now: i === 0 ? { id: 'a2', name: 'Office Max 2' } : { id: 'own', name: 'server login' }, switchAt: .98, limited: [],
      usage: [{ id: 'own', name: 'server login', usage: { fiveHour: { pct: [98, 41, 12, 63][i], resetsAt: NOW + 2 * H }, sevenDay: { pct: [61, 44, 20, 52][i], resetsAt: NOW + 3 * 864e5 } } }, { id: 'a2', name: 'Office Max 2', usage: { fiveHour: { pct: [23, 0, 0, 5][i], resetsAt: NOW + 4 * H }, sevenDay: { pct: [18, 4, 0, 9][i], resetsAt: NOW + 6 * 864e5 } } }] })),
    auto: true, switchAt: 98, oauth: true },
};
const DIGEST_RUNS = [['shop-frontend', 'Checkout page par total khotu aave che — fix karo ane tests chalavo', 'done'], ['billing-api', 'Aaje na fail thayela invoices batavo ane retry karo', 'done'], ['seo-site', 'Badha blog posts ma meta description add karo', 'done'], ['shop-frontend', 'Haa, staging par deploy karo', 'running']];
const vary = (p, sv) => { const j = JSON.parse(JSON.stringify(FIX[p])); if (p === '/api/apps') { j.server = sv; j.host = sv + '-01'; const k = SERVERS.indexOf(sv); if (k > 0) { j.apps = j.apps.slice(k % 3, (k % 3) + 3 + k % 2); j.load = [0.4 + k * .3, .5, .4]; } }
  if (p === '/api/monitor') { j.server = sv; const k = SERVERS.indexOf(sv); if (k > 0) { const keep = Object.keys(j.sites).filter(h => !/status/.test(h)).slice(0, 2 + (k % 2)); j.sites = Object.fromEntries(keep.map(h => [h.replace('.example.com', '-' + sv + '.example.com'), { ...j.sites[h], host: h.replace('.example.com', '-' + sv + '.example.com') }])); j.events = []; j.hostNow = [NOW, 10 + k * 9, 40 + k * 6, .6]; } }
  return j; };
async function wire(ctx) {
  await ctx.route(/\/api\/(servers|processes|apps|monitor|claude-accounts)(\?.*)?$/, r => { const u = new URL(r.request().url()), p = u.pathname, sv = u.searchParams.get('server') || 'web-prod'; if (!FIX[p]) return r.continue(); return r.fulfill({ json: vary(p, sv) }); });
  await ctx.route(/\/api\/me(\?.*)?$/, async r => { const res = await r.fetch(); const j = await res.json(); j.servers = SERVERS; j.server = 'web-prod'; r.fulfill({ json: j }); });
  await ctx.route(/\/api\/dashboard\?/, async r => { const res = await r.fetch(); const j = await res.json(); j.server = 'web-prod'; if (j.health) { j.health.host = 'web-prod-01'; j.health.cpus = 8; j.health.load = [1.4, 1.2, 1.0]; j.health.mem = { total: 32e9, free: 13e9 }; j.health.disk = { total: 500e9, free: 210e9 }; j.health.uptime = 41 * 864e5; }
    j.processes = [{ pid: 48211, title: 'Fix checkout total rounding', status: 'busy', elapsed: 240, rssMB: 310, cpu: 12, sessionId: heroId }, { pid: 48390, title: 'SEO audit — missing meta tags', status: 'idle', elapsed: 1900, rssMB: 280, cpu: 0 }];
    j.jobs = []; j.alerts = []; j.now = { ...j.now, live: 2, busy: 1, procs: 2, jobsRunning: 1 }; j.activity = (j.activity || []).filter(a => ['rahul', 'aarav', 'meera', 'rohan', 'isha'].includes(a.user)); r.fulfill({ json: j }); });
  await ctx.route(/\/api\/digest\?/, async r => { const res = await r.fetch(); const j = await res.json(); if (!j.runs.length && j.digest) j.runs = DIGEST_RUNS.map(([p, q, st], i) => ({ server: i === 1 ? 'api-node' : 'web-prod', cwd: '/srv/' + p, prompt: q, at: NOW - (5 - i) * 50 * 60e3, status: st })); r.fulfill({ json: j }); });
  await ctx.route(/\/api\/team-usage\?/, async r => { const res = await r.fetch(); const j = await res.json(); for (const m of j.members) m.servers = m.servers.map((s, i) => ({ ...s, name: ['web-prod', 'api-node', 'seo-site', 'store-db'][(i + m.username.charCodeAt(0)) % 4] })); r.fulfill({ json: j }); });
}
async function toWebp(page, png, out, maxW) {
  const b64 = fs.readFileSync(png).toString('base64');
  const data = await page.evaluate(async ({ b64, maxW }) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const s = Math.min(1, maxW / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.84); }, { b64, maxW });
  fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64')); return out;
}
const clean = async p => { await p.addStyleTag({ content: '.toast,#pnudge,.pnudge,.vz-tip{display:none!important} *{caret-color:transparent!important}' }); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const login = async ctx => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(B + '/'); await p.fill('#un', 'rahul'); await p.fill('#pw', 'DemoPass-12345'); await p.click('button'); await p.waitForSelector('#navlist .nav'); return p; };
  const shots = [];
  // ---------- desktop ----------
  const dctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata' }); await wire(dctx);
  const d = await login(dctx); await clean(d); await d.evaluate(() => { localStorage.setItem('devhub-srv', 'web-prod'); sessionStorage.setItem('devhub-srv-tab', 'web-prod'); });
  // 1 hero chat with a live permission card
  await d.goto(B + '/#code/' + heroId); await d.waitForSelector('#msgs .a', { timeout: 20000 }); await d.waitForTimeout(1200); await clean(d);
  await d.evaluate(() => { renderPerm({ rid: 'p1', tool: 'Bash', description: 'Build and deploy to staging', input: JSON.stringify({ command: 'npm run build && npm run deploy -- --env staging' }), canAlways: true, approver: 'self' }, 1, document.getElementById('msgs'));
    C.activity = 'Waiting for your permission'; C.jobStart = Date.now() - 41000; setStatus(true); document.getElementById('cscroll').scrollTop = 1e9; });
  await d.waitForTimeout(500); await d.screenshot({ path: T + '/png/chat.png' }); shots.push(['chat', 2400]);
  // 2 dashboard: digest + team
  await d.goto(B + '/#overview'); await d.waitForSelector('.dg .dg-hl', { timeout: 30000 }); await d.waitForSelector('.team-t'); await d.waitForTimeout(1500); await clean(d);
  await (await d.$('.dg')).screenshot({ path: T + '/png/digest.png' }); shots.push(['digest', 2000]);
  const teamGrid = await d.evaluateHandle(() => document.querySelector('.team-t').closest('.vz-grid2')); await teamGrid.asElement().screenshot({ path: T + '/png/team.png' }); shots.push(['team', 2200]);
  const kp = await d.evaluateHandle(() => [...document.querySelectorAll('.vz-grid2.wide')].find(g => /Output tokens per day/.test(g.textContent))); if (kp) { await kp.asElement().scrollIntoViewIfNeeded(); await kp.asElement().screenshot({ path: T + '/png/usage.png' }); shots.push(['usage', 2200]); }
  // 3 requests
  await d.goto(B + '/#requests'); await d.waitForTimeout(2500); await clean(d); await d.screenshot({ path: T + '/png/requests.png' }); shots.push(['requests', 2400]);
  // 4 apps & sites
  await d.goto(B + '/#apps'); await d.waitForTimeout(3500); await clean(d); await d.screenshot({ path: T + '/png/apps.png' }); shots.push(['apps', 2400]);
  // 5 accounts
  await d.goto(B + '/#accounts'); await d.waitForSelector('#ca-srv table', { timeout: 20000 }); await d.waitForTimeout(800); await clean(d); await d.screenshot({ path: T + '/png/accounts.png' }); shots.push(['accounts', 2400]);
  // ---------- phone ----------
  const mctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'Asia/Kolkata', storageState: await dctx.storageState() }); await wire(mctx);
  await mctx.addInitScript(() => { class FSR { start() { const say = 'Haa, badha blog posts ma meta description add karo ane'; setTimeout(() => this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: say }], { isFinal: false })] }), 300); } stop() {} abort() {} }
    window.SpeechRecognition = FSR; window.webkitSpeechRecognition = FSR; navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('x')); });
  const m = await mctx.newPage(); m.on('pageerror', e => errs.push('m:' + e.message));
  await m.goto(B + '/#code'); await m.waitForSelector('#citems .item'); await m.waitForTimeout(1500); await clean(m); await m.screenshot({ path: T + '/png/m-list.png' }); shots.push(['m-list', 900]);
  await m.goto(B + '/#code/' + heroId); await m.waitForSelector('#msgs .a'); await m.waitForTimeout(1200); await clean(m);
  await m.evaluate(() => { document.getElementById('cscroll').scrollTop = 1e9; }); await m.screenshot({ path: T + '/png/m-chat.png' }); shots.push(['m-chat', 900]);
  await m.tap('#micb'); await m.waitForTimeout(1600); await m.evaluate(() => { document.getElementById('cscroll').scrollTop = 1e9; }); await m.screenshot({ path: T + '/png/m-voice.png' }); shots.push(['m-voice', 900]);
  // convert
  const conv = await (await b.newContext()).newPage();
  for (const [n, w] of shots) { const o = await toWebp(conv, T + '/png/' + n + '.png', path.join(OUT, n + '.webp'), w); console.log(n, Math.round(fs.statSync(o).size / 1024) + ' KB'); }
  console.log('errors:', errs.length ? errs : 'none'); await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
