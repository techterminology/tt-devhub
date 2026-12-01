// Real TT DevHub UI, fictional data → marketing screenshots (webp) for the landing page.
const { fs, path, chromium, T, B, heroId, NOW, H, SERVERS, FIX, wire, toWebp, clean } = require('./common');
const OUT = path.join(__dirname, '..', '..', 'public', 'landing-img'); fs.mkdirSync(OUT, { recursive: true });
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
