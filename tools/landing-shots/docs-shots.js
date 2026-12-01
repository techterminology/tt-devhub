// Real TT DevHub UI, fictional demo data → step-by-step screenshots for docs/img/*.webp
// Run against the demo hub only (see README). Never point this at the live portal.
const { fs, path, chromium, T, B, heroId, NOW, wire, toWebp, clean } = require('./common');
const OUT = path.join(__dirname, '..', '..', 'docs', 'img'); fs.mkdirSync(OUT, { recursive: true });
const DEV_PASS = 'DemoDev-12345';
const COACH = { verdict: 'unclear', question: 'Did you mean this?', improved: 'In shop-frontend, fix the checkout total so it rounds to 2 decimals (₹) on the cart and order summary. Add a unit test for 3 items with discounts, run the tests, and show me the diff before deploying.', missing: ['Which page — cart, checkout or both?', 'Should it deploy after the fix?'], tip: 'Name the project, the exact screen and what "done" looks like.' };

(async () => {
  const b = await chromium.launch(); const errs = []; const shots = [];
  const login = async (ctx, u, pw) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(u + ':' + e.message)); await p.goto(B + '/'); await p.fill('#un', u); await p.fill('#pw', pw); await p.click('button'); await p.waitForSelector('#navlist .nav'); await clean(p); await p.evaluate(() => { localStorage.setItem('devhub-srv', 'web-prod'); sessionStorage.setItem('devhub-srv-tab', 'web-prod'); localStorage.setItem('devhub-coach', 'on'); }); return p; };
  const snap = async (p, name, w = 1600, el) => { await clean(p); await p.waitForTimeout(300); const f = T + '/png/d-' + name + '.png'; if (el) await (typeof el === 'string' ? p.locator(el).first() : el).screenshot({ path: f }); else await p.screenshot({ path: f }); shots.push([name, w]); };
  const page = async (p, hash, wait, ms = 1500) => { await p.goto(B + '/#' + hash); if (wait) await p.waitForSelector(wait, { timeout: 20000 }).catch(() => errs.push('wait ' + hash + ' ' + wait)); await p.waitForTimeout(ms); };
  const drawer = async (p, btn, name) => { await p.click(btn); await p.waitForSelector('#drawer.on', { timeout: 8000 }); await p.waitForTimeout(700); await snap(p, name); await p.keyboard.press('Escape'); await p.waitForTimeout(400); await p.evaluate(() => { const d = document.getElementById('drawer'); if (d.classList.contains('on') && window.closeDrawer) closeDrawer(); }); };

  // ---------- desktop, admin (rahul) ----------
  const dctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, timezoneId: 'Asia/Kolkata' }); await wire(dctx);
  await dctx.route(/\/api\/prompt-help$/, r => r.fulfill({ json: COACH }));
  // Files: show the fictional project at /srv/shop-frontend (really in the demo folder)
  const REAL = T + '/srv', enc = encodeURIComponent;
  await dctx.route(/\/api\/files(\/text|\/raw)?(\?|$)/, async r => { const u = r.request().url().replace(/=%2Fsrv(%2F|&|$)/g, '=' + enc(REAL) + '$1');
    const res = await r.fetch({ url: u }); const body = (await res.text()).split('"' + T + '"').join('"/srv"').split(REAL).join('/srv'); r.fulfill({ status: res.status(), headers: res.headers(), body }); });
  // Activity: a short, readable fictional history
  const AU = [[2, 'aarav', 'session-new', { cwd: '/srv/shop-frontend', title: 'Fix checkout total rounding' }], [6, 'rahul', 'approval-ok', { target: 'aarav', what: 'Deploy to staging' }], [11, 'meera', 'file-save', { path: '/srv/seo-site/src/pages/faq.tsx', bytes: 4120 }],
    [25, 'rohan', 'request-new', { title: 'Add order tracking screen' }], [40, 'isha', 'login', { ip: '203.0.113.24' }], [55, 'rahul', 'project-update', { name: 'Shop Frontend', members: ['aarav', 'meera'] }], [70, 'aarav', 'prompt-coach', { verdict: 'vague', chars: 31 }],
    [95, 'rahul', 'user-update', { target: 'isha', perms: ['chat', 'new'] }], [130, 'meera', 'session-stop', { title: 'SEO audit — missing meta tags' }], [180, 'rahul', 'share-create', { label: 'Docs for new developer', days: 7 }], [240, 'rohan', 'voice', { secs: 6.2, lang: 'gu' }], [300, 'aarav', 'login', { ip: '203.0.113.11' }]]
    .map(([m, user, action, x]) => ({ ts: new Date(NOW - m * 60e3).toISOString(), user, action, ...x }));
  await dctx.route(/\/api\/audit(\?|$)/, r => r.fulfill({ json: AU }));
  await dctx.route(/\/api\/approvals(\?|$)/, r => r.fulfill({ json: { items: [{ server: 'web-prod', rid: 'r1', job: 'j1', owner: 'aarav', tool: 'Bash', title: 'Fix checkout total rounding', sessionId: heroId, cwd: '/srv/shop-frontend', at: NOW - 90e3,
    description: 'Build and deploy to staging', input: JSON.stringify({ command: 'npm run build && npm run deploy -- --env staging' }), canAlways: true }] } }));
  await dctx.route(/\/api\/release(\?|$)/, r => r.fulfill({ json: { latest: { name: 'tt-devhub-20261201-1800.zip', size: 2.4 * 1048576, at: NOW - 20 * 60e3, sha256: '9c1f4be27a03d6e85b0f71c2aa4e9d3087f6b5c1e2d4a9f0b3c7e6d5a4b3c2d1' } } }));
  await dctx.route(/\/api\/shares(\?|$)/, r => r.request().method() === 'GET' ? r.fulfill({ json: { shares: [{ id: 's1', label: 'Docs for new developer', active: true, expires: NOW + 6 * 864e5, views: 12, downloads: 3, url: 'https://devhub.example.com/share/demo-link-not-real' }] } }) : r.continue());
  const lp = await dctx.newPage(); await lp.goto(B + '/'); await lp.waitForSelector('#un'); await lp.fill('#un', 'rahul'); await snap(lp, 'login', 1400); await lp.close();
  const d = await login(dctx, 'rahul', 'DemoPass-12345');
  // developer password on the demo hub (fictional account)
  const st = await d.evaluate(async pw => (await fetch('/api/users/aarav', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Requested-With': 'devhub' }, body: JSON.stringify({ resetPassword: true, password: pw }) })).status, DEV_PASS); if (st !== 200) errs.push('aarav reset ' + st);

  await page(d, 'overview', '.dg .dg-hl', 2000); await snap(d, 'dashboard');
  await page(d, 'code', '#citems .item'); await snap(d, 'code-list');
  await page(d, 'code/' + heroId, '#msgs .a', 1500);
  await d.evaluate(() => { renderPerm({ rid: 'p1', tool: 'Bash', description: 'Build and deploy to staging', input: JSON.stringify({ command: 'npm run build && npm run deploy -- --env staging' }), canAlways: true, approver: 'self' }, 1, document.getElementById('msgs'));
    C.activity = 'Waiting for your permission'; C.jobStart = Date.now() - 41000; setStatus(true); document.getElementById('cscroll').scrollTop = 1e9; });
  await snap(d, 'code-chat');
  await page(d, 'code/new', '#ta', 1200);
  await d.evaluate(() => { const c = document.getElementById('cwd'); if (c) c.value = '/srv/shop-frontend'; }); await d.fill('#ta', 'checkout total is wrong fix it'); await d.click('#coachb'); await d.waitForSelector('.coach-imp', { timeout: 8000 }).catch(() => errs.push('coach')); await d.waitForTimeout(500); await snap(d, 'code-coach');
  await page(d, 'projects', '#pj-list', 1500); await snap(d, 'projects');
  if (await d.$('#pj-new')) await drawer(d, '#pj-new', 'project-new');
  await page(d, 'requests', '#rq-list', 1500); await snap(d, 'requests');
  if (await d.$('#rq-new')) await drawer(d, '#rq-new', 'request-new');
  await page(d, 'sessions', null, 2000); await snap(d, 'sessions');
  await page(d, 'files/' + encodeURIComponent('/srv/shop-frontend/src/lib/cart.ts'), null, 2500); await snap(d, 'files');
  await page(d, 'users', '#addu', 1500); await snap(d, 'team');
  await drawer(d, '#addu', 'team-add');
  await page(d, 'approvals', null, 1500); await snap(d, 'approvals');
  await page(d, 'logins', null, 1500); await snap(d, 'signins');
  await page(d, 'audit', null, 1500); await snap(d, 'activity');
  await page(d, 'servers', '#adds', 1500); await snap(d, 'servers');
  await drawer(d, '#adds', 'server-add');
  await page(d, 'apps', null, 3500); await snap(d, 'apps');
  await page(d, 'accounts', '#ca-srv table', 1000); await snap(d, 'accounts');
  await page(d, 'settings', null, 1500); await snap(d, 'settings');
  await page(d, 'docs', null, 1500); await snap(d, 'docs');

  // ---------- desktop, developer (aarav) ----------
  const vctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, timezoneId: 'Asia/Kolkata' }); await wire(vctx);
  const v = await login(vctx, 'aarav', DEV_PASS);
  await page(v, 'overview', null, 2500); await snap(v, 'dev-workspace');

  // ---------- phone, developer ----------
  const mctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Kolkata', storageState: await dctx.storageState() }); await wire(mctx);
  await mctx.addInitScript(() => { class FSR { start() { const say = 'Haa, badha blog posts ma meta description add karo ane'; setTimeout(() => this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: say }], { isFinal: false })] }), 300); } stop() {} abort() {} }
    window.SpeechRecognition = FSR; window.webkitSpeechRecognition = FSR; navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('x')); });
  const m = await mctx.newPage(); m.on('pageerror', e => errs.push('m:' + e.message));
  await m.goto(B + '/#code'); await m.waitForSelector('#citems .item'); await m.waitForTimeout(1500); await snap(m, 'phone-list', 780);
  await m.goto(B + '/#code/' + heroId); await m.waitForSelector('#msgs .a'); await m.waitForTimeout(1200); await m.evaluate(() => { document.getElementById('cscroll').scrollTop = 1e9; }); await snap(m, 'phone-chat', 780);
  await m.tap('#micb'); await m.waitForTimeout(1600); await m.evaluate(() => { document.getElementById('cscroll').scrollTop = 1e9; }); await snap(m, 'phone-voice', 780);

  const conv = await (await b.newContext()).newPage();
  for (const [n, w] of shots) { const o = await toWebp(conv, T + '/png/d-' + n + '.png', path.join(OUT, n + '.webp'), w); console.log(n, Math.round(fs.statSync(o).size / 1024) + ' KB'); }
  console.log('errors:', errs.length ? errs : 'none'); await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
