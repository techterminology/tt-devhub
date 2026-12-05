// TT DevHub — advanced dashboard (Overview). Loaded by index.html; uses its helpers: api, esc, fmtN, fmtB, ago, dur, go, isAdm, ME, SRV, toast.
(function () {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const el = (tag, attrs = {}, kids = []) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'text') n.textContent = v; else if (k === 'class') n.className = v; else n.setAttribute(k, v); } for (const c of [].concat(kids)) if (c != null) n.append(c); return n; };
  const sv = (tag, attrs = {}) => { const n = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const shortDate = k => new Date(k + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const nice = max => { if (max <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(max))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= max) return m * p; return 10 * p; };

  // ---------- tooltip (values lead, labels follow; textContent only) ----------
  let tip;
  function showTip(evt, title, rows) {
    if (!tip) { tip = el('div', { class: 'vz-tip', role: 'tooltip' }); document.body.append(tip); }
    tip.replaceChildren(el('div', { class: 'vz-tip-h', text: title }), ...rows.map(r => el('div', { class: 'vz-tip-r' }, [
      r.color ? el('span', { class: 'vz-key', style: `background:${r.color}` }) : null, el('b', { text: r.value }), el('span', { text: ' ' + (r.label || '') })])));
    tip.style.display = 'block';
    const x = evt.clientX ?? (evt.target.getBoundingClientRect().left + 10), y = evt.clientY ?? evt.target.getBoundingClientRect().top;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 8, x + 14) + 'px';
    tip.style.top = Math.max(8, y - h - 12) + 'px';
  }
  const hideTip = () => { if (tip) tip.style.display = 'none'; };
  const hover = (node, fn) => { node.setAttribute('tabindex', '0'); node.addEventListener('pointermove', e => fn(e)); node.addEventListener('focus', e => fn(e)); node.addEventListener('pointerleave', hideTip); node.addEventListener('blur', hideTip); };

  // ---------- sparkline ----------
  function spark(values) {
    const W = 120, H = 32, n = values.length, max = Math.max(1, ...values);
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'vz-spark', 'aria-hidden': 'true' });
    const pts = values.map((v, i) => [n === 1 ? W / 2 : (i / (n - 1)) * (W - 6) + 3, H - 4 - (v / max) * (H - 8)]);
    if (pts.length > 1) s.append(sv('path', { d: `M${pts[0][0]},${H - 2}L${pts.map(p => p.join(',')).join('L')}L${pts[pts.length - 1][0]},${H - 2}Z`, fill: css('--vz-1'), 'fill-opacity': 0.1, stroke: 'none' }));
    s.append(sv('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: css('--vz-1'), 'stroke-width': 1.75, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    const last = pts[pts.length - 1]; if (last) s.append(sv('circle', { cx: last[0], cy: last[1], r: 3, fill: css('--vz-1'), stroke: css('--vz-surface'), 'stroke-width': 2 }));
    return s;
  }
  function tile(label, value, cur, prev, trend, sub, icon) {
    const t = el('div', { class: 'card vz-tile' });
    const lab = el('div', { class: 'vz-tile-l' }); if (icon && typeof ic === 'function') { const b = el('span', { class: 'vz-tile-ic' }); b.innerHTML = ic(icon); lab.append(b); } lab.append(el('span', { text: label }));
    t.append(lab, el('div', { class: 'vz-tile-v', text: value }));
    const row = el('div', { class: 'vz-tile-row' });
    if (prev != null) {
      const d = prev ? Math.round(((cur - prev) / prev) * 100) : null;
      row.append(el('span', { class: 'vz-delta ' + (d == null ? 'flat' : d > 0 ? 'up' : d < 0 ? 'down' : 'flat'), title: `previous period: ${fmtN(prev)}`, text: d == null ? (cur ? 'new this period' : 'no activity') : `${d >= 0 ? '↑' : '↓'} ${Math.abs(d) > 999 ? fmtN(Math.abs(d)) : Math.abs(d)}% vs prev ${days}d` }));
    } else if (sub) row.append(el('span', { class: 'vz-delta flat', text: sub }));
    if (trend) row.append(spark(trend));
    t.append(row);
    return t;
  }

  // ---------- stacked columns (one axis) ----------
  function columns(series, keys, colors, { height = 220, fmt = fmtN, labelOf, width = 760 } = {}) {
    const W = width, H = height, L = 46, R = 8, T = 10, B = 26, n = series.length;
    const totals = series.map(d => keys.reduce((a, k) => a + (d.v[k] || 0), 0));
    const top = nice(Math.max(...totals, 0)), pw = (W - L - R) / n, bw = Math.max(2, Math.min(28, pw - 2));
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'vz-chart', role: 'img' });
    for (let i = 0; i <= 4; i++) {
      const y = T + (H - T - B) * (1 - i / 4), v = (top * i) / 4;
      s.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: i ? css('--vz-grid') : css('--vz-axis'), 'stroke-width': 1 }));
      const tx = sv('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', class: 'vz-tick' }); tx.textContent = fmt(v); s.append(tx);
    }
    const every = Math.ceil(n / Math.max(3, Math.floor(W / 95)));
    series.forEach((d, i) => {
      const x = L + i * pw + (pw - bw) / 2; let y = H - B;
      const g = sv('g', { class: 'vz-col' });
      g.append(sv('rect', { x: L + i * pw, y: T, width: pw, height: H - T - B, fill: 'transparent' })); // hit area: the whole column slot
      keys.forEach((k, ki) => {
        const v = d.v[k] || 0; if (!v) return;
        const h = ((H - T - B) * v) / top, isTop = keys.slice(ki + 1).every(k2 => !(d.v[k2] || 0));
        const segH = Math.max(1, h - (isTop ? 0 : 2)); // 2px surface gap between stacked segments
        y -= h;
        g.append(isTop ? sv('path', { d: roundTop(x, y, bw, segH, Math.min(4, bw / 2, segH)), fill: colors[ki] }) : sv('rect', { x, y: y + 2, width: bw, height: segH, fill: colors[ki] }));
      });
      if (i % every === 0 || (i === n - 1 && (n - 1) % every >= every / 2)) { const lastLbl = i === n - 1 && i > 0; const tx = sv('text', { x: lastLbl ? W - R : L + i * pw + pw / 2, y: H - 8, 'text-anchor': lastLbl ? 'end' : 'middle', class: 'vz-tick' }); tx.textContent = labelOf ? labelOf(d) : shortDate(d.date); s.append(tx); }
      hover(g, e => showTip(e, shortDate(d.date), [{ value: fmt(totals[i]), label: 'total' }, ...keys.map((k, ki) => ({ value: fmt(d.v[k] || 0), label: k, color: colors[ki] })).filter((r, ki) => d.v[keys[ki]])]));
      s.append(g);
    });
    return s;
  }
  function roundTop(x, y, w, h, r) { return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; }

  // ---------- ranked horizontal bars ----------
  function hbars(items, { color, colorOf, fmt = fmtN, max = 8 } = {}) {
    const wrap = el('div', { class: 'vz-hbars' });
    const list = items.slice(0, max), top = Math.max(1, ...list.map(i => i.v));
    const total = items.reduce((a, i) => a + i.v, 0);
    for (const it of list) {
      const row = el('div', { class: 'vz-hrow' });
      const bar = el('div', { class: 'vz-hbar', style: `width:${Math.max(1.5, (it.v / top) * 100)}%;background:${colorOf ? colorOf(it.name) : color}` });
      row.append(el('div', { class: 'vz-hname', text: it.name }), el('div', { class: 'vz-htrack' }, bar), el('div', { class: 'vz-hval', text: `${fmt(it.v)} · ${pct(it.v, total)}%` }));
      hover(row, e => showTip(e, it.name, [{ value: fmt(it.v), label: `(${pct(it.v, total)}% of total)` }]));
      wrap.append(row);
    }
    if (items.length > max) { const rest = items.slice(max).reduce((a, i) => a + i.v, 0); wrap.append(el('div', { class: 'small mute', text: `+ ${items.length - max} more (${fmt(rest)})` })); }
    return wrap;
  }

  // ---------- heatmap weekday × hour (sequential, one hue) ----------
  function heatmap(heat) {
    const ramp = ['--vz-seq1', '--vz-seq2', '--vz-seq3', '--vz-seq4', '--vz-seq5'].map(css);
    const bs = matchMedia('(max-width:600px)').matches ? 3 : 1, hz = h => String(h % 24).padStart(2, '0');
    if (bs > 1) heat = heat.map(row => Array.from({ length: 24 / bs }, (_, i) => row.slice(i * bs, i * bs + bs).reduce((a, v) => a + v, 0)));
    const max = Math.max(1, ...heat.flat());
    const bin = v => (v ? Math.min(4, Math.floor((v / max) * 5 - 1e-9)) : -1);
    const W = bs > 1 ? 340 : 760, L = bs > 1 ? 34 : 38, T = 4, cw = (W - L - 4) / (24 / bs), ch = bs > 1 ? 24 : 20, H = T + 7 * (ch + 3) + 20;
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'vz-chart', role: 'img' });
    const order = [1, 2, 3, 4, 5, 6, 0];
    order.forEach((wd, r) => {
      const ty = sv('text', { x: L - 6, y: T + r * (ch + 3) + ch / 2 + 4, 'text-anchor': 'end', class: 'vz-tick' }); ty.textContent = WD[wd]; s.append(ty);
      heat[wd].forEach((v, h) => {
        const b = bin(v);
        const c = sv('rect', { x: L + h * cw + 1, y: T + r * (ch + 3), width: cw - 2, height: ch, rx: 3, fill: b < 0 ? css('--vz-empty') : ramp[b], class: 'vz-cell' });
        hover(c, e => showTip(e, `${WD[wd]} ${hz(h * bs)}:00–${hz(h * bs + bs)}:00`, [{ value: String(v), label: v === 1 ? 'prompt' : 'prompts' }]));
        s.append(c);
      });
    });
    for (let h = 0; h < 24 / bs; h += bs > 1 ? 1 : 3) { const t = sv('text', { x: L + h * cw + cw / 2, y: H - 4, 'text-anchor': 'middle', class: 'vz-tick' }); t.textContent = hz(h * bs) + 'h'; s.append(t); }
    const legend = el('div', { class: 'vz-legend' }, [el('span', { class: 'small mute', text: 'Fewer' }), ...ramp.map(c => el('span', { class: 'vz-swatch', style: `background:${c}` })), el('span', { class: 'small mute', text: `More (max ${max} prompts / ${bs > 1 ? bs + ' hours' : 'hour'})` })]);
    return el('div', {}, [s, legend]);
  }

  // ---------- meter (fill carries severity) ----------
  function meter(label, frac, text) {
    const sev = frac >= 0.9 ? 'crit' : frac >= 0.75 ? 'warn' : 'ok';
    return el('div', { class: 'vz-meter' }, [
      el('div', { class: 'vz-meter-h' }, [el('span', { text: label }), el('b', { text })]),
      el('div', { class: 'vz-meter-t ' + sev }, el('div', { class: 'vz-meter-f ' + sev, style: `width:${Math.min(100, Math.max(1, frac * 100))}%` })),
      sev !== 'ok' ? el('div', { class: 'small', text: sev === 'crit' ? '✕ Critical' : '▲ High' }) : null]);
  }

  // ---------- Analytics studio: one big interactive chart with metric tabs + previous-period comparison ----------
  const prettyModel = n => { const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/i.exec(n || ''); return m ? m[1][0].toUpperCase() + m[1].slice(1) + ' ' + m[2] + (m[3] ? '.' + m[3] : '') : n; };
  const METRICS = [['tokens', 'Tokens processed', 'everything Claude read and wrote'], ['out', 'Output tokens', 'text and code Claude wrote'], ['prompts', 'Prompts', 'messages sent to Claude'], ['tools', 'Tool calls', 'commands, file reads and edits'], ['sessions', 'Active sessions', 'chats with activity']];
  function smoothPath(pts) {
    const n = pts.length; if (n < 3) return 'M' + pts.map(p => p.join(',')).join('L');
    const dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (!m[i]) { t[i] = t[i + 1] = 0; continue; } const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b; if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; } }
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`; }
    return d;
  }
  function trendChart(cur, prev, fmt, label) {
    const narrow = matchMedia('(max-width:600px)').matches, W = narrow ? 400 : 760, H = narrow ? 250 : 270, L = narrow ? 40 : 50, R = narrow ? 8 : 14, T = 14, B = 30, n = cur.length, PW = W - L - R, PH = H - T - B;
    const top = nice(Math.max(1, ...cur.map(x => x.v), ...(prev || []).map(x => x.v)));
    const X = i => L + (n === 1 ? PW / 2 : (i / (n - 1)) * PW), Y = v => T + PH * (1 - v / top);
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${label} per day, this period${prev ? ' and the previous period' : ''}` });
    const gid = 'stg' + Math.random().toString(36).slice(2, 7), defs = sv('defs'), g = sv('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
    g.append(sv('stop', { offset: '0%', 'stop-color': css('--acc'), 'stop-opacity': 0.22 }), sv('stop', { offset: '100%', 'stop-color': css('--acc'), 'stop-opacity': 0 })); defs.append(g); s.append(defs);
    for (let i = 0; i <= 4; i++) { const y = T + PH * (1 - i / 4); s.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: i ? css('--vz-grid') : css('--vz-axis'), 'stroke-width': 1 })); const tx = sv('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'vz-tick' }); tx.textContent = fmt(top * i / 4); s.append(tx); }
    const step = Math.max(1, Math.ceil(n / (n <= 7 ? 7 : narrow ? 4 : 6)));
    for (let i = 0; i < n; i += step) { const tx = sv('text', { x: X(i), y: H - 8, 'text-anchor': i === 0 && n > 1 ? 'start' : 'middle', class: 'vz-tick' }); tx.textContent = n <= 7 ? WD[new Date(cur[i].date + 'T12:00:00').getDay()] + ' ' + new Date(cur[i].date + 'T12:00:00').getDate() : shortDate(cur[i].date); s.append(tx); }
    if (prev && prev.length === n) s.append(sv('path', { d: smoothPath(prev.map((x, i) => [X(i), Y(x.v)])), fill: 'none', stroke: css('--vz-prev') || '#b5afa4', 'stroke-width': 2, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round' }));
    const pts = cur.map((x, i) => [X(i), Y(x.v)]), line = smoothPath(pts);
    if (n > 1) s.append(sv('path', { d: `${line}L${pts[n - 1][0]},${T + PH}L${pts[0][0]},${T + PH}Z`, fill: `url(#${gid})` }));
    s.append(sv('path', { d: line, fill: 'none', stroke: css('--acc'), 'stroke-width': 2.25, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    s.append(sv('circle', { cx: pts[n - 1][0], cy: pts[n - 1][1], r: 4, class: 'st-dot' }));
    const xl = sv('line', { y1: T, y2: T + PH, class: 'st-x st-hl' }), pd = sv('circle', { r: 4, class: 'st-pdot st-hl' }), cd = sv('circle', { r: 5, class: 'st-dot st-hl' });
    s.append(xl, pd, cd);
    const wrap = el('div', { class: 'st-wrap', tabindex: '0' }, s);
    let at = n - 1;
    const show = (i, evt) => {
      at = Math.max(0, Math.min(n - 1, i)); const x = X(at); wrap.classList.add('hov');
      xl.setAttribute('x1', x); xl.setAttribute('x2', x); cd.setAttribute('cx', x); cd.setAttribute('cy', Y(cur[at].v));
      const p = prev && prev[at]; if (p) { pd.setAttribute('cx', x); pd.setAttribute('cy', Y(p.v)); pd.style.display = ''; } else pd.style.display = 'none';
      const rows = [{ color: css('--acc'), value: fmt(cur[at].v), label: label.toLowerCase() }];
      if (p) { rows.push({ color: css('--vz-prev') || '#b5afa4', value: fmt(p.v), label: `on ${shortDate(p.date)} (before)` }); if (p.v) { const dd = Math.round(((cur[at].v - p.v) / p.v) * 100); rows.push({ value: dd > 300 ? `↑ ${Math.round(cur[at].v / p.v)}×` : `${dd >= 0 ? '↑' : '↓'} ${Math.abs(dd)}%`, label: 'vs before' }); } }
      const r = s.getBoundingClientRect(), e = evt && evt.clientX != null ? evt : { clientX: r.left + (x / W) * r.width, clientY: r.top + (Y(cur[at].v) / H) * r.height };
      showTip(e, dayLabel(cur[at].date, cur[n - 1].date), rows);
    };
    wrap.addEventListener('pointermove', e => { const r = s.getBoundingClientRect(); show(Math.round((((e.clientX - r.left) / r.width) * W - L) / PW * (n - 1)), e); });
    wrap.addEventListener('pointerleave', () => { wrap.classList.remove('hov'); hideTip(); });
    wrap.addEventListener('focus', () => show(at)); wrap.addEventListener('blur', () => { wrap.classList.remove('hov'); hideTip(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(at + (e.key === 'ArrowRight' ? 1 : -1)); } });
    return wrap;
  }
  function insights(d) {
    const T = d.totals, out = [];
    if (T.cur.prompts) {
      const per = T.cur.tokens / T.cur.prompts, pp = T.prev.prompts ? T.prev.tokens / T.prev.prompts : 0, dd = pp ? Math.round(((per - pp) / pp) * 100) : null;
      out.push(['💡', `${fmtN(per)} tokens per prompt`, dd == null ? 'how much each message costs on average' : `${Math.abs(dd)}% ${dd <= 0 ? 'less' : 'more'} than the previous ${days} days${dd <= -5 ? ' — chats got cheaper' : dd >= 5 ? ' — chats got heavier' : ''}`]);
    }
    let best = [0, 0, 0]; d.heat.forEach((row, wd) => row.forEach((v, h) => { if (v > best[0]) best = [v, wd, h]; }));
    if (best[0]) out.push(['⏱', `Busiest: ${WD[best[1]]} ${String(best[2]).padStart(2, '0')}:00`, `${best[0]} prompts in that hour slot (India time)`]);
    const mt = d.models.reduce((a, m) => a + m.out, 0);
    if (mt && d.models[0]) out.push(['🧠', `${prettyModel(d.models[0].name)} wrote ${pct(d.models[0].out, mt)}%`, `of all output · ${d.models.length} model${d.models.length > 1 ? 's' : ''} used`]);
    const busiest = d.series.reduce((a, x) => (x.prompts > a.prompts ? x : a), d.series[0] || { prompts: 0 });
    if (out.length < 3 && busiest.prompts) out.push(['📈', `Top day: ${shortDate(busiest.date)}`, `${busiest.prompts} prompts, ${fmtN(busiest.tokens)} tokens`]);
    if (!out.length) return null;
    return el('div', { class: 'st-ins' }, out.slice(0, 3).map(([i, b, t]) => el('div', { class: 'st-in' }, [el('div', { class: 'st-in-i', text: i, 'aria-hidden': 'true' }), el('div', { style: 'min-width:0' }, [el('b', { text: b }), el('span', { text: t })])])));
  }
  function studio(d, byModel) {
    const c = el('section', { class: 'card vz-card st-card' });
    let metric = localStorage.getItem('devhub-metric'); if (!METRICS.some(m => m[0] === metric)) metric = 'tokens';
    let mode = localStorage.getItem('devhub-metric-mode') === 'models' ? 'models' : 'trend';
    const ins = insights(d); if (ins) c.append(ins);
    const tabs = el('div', { class: 'st-tabs', role: 'tablist', 'aria-label': 'Metric' }), view = el('div', { class: 'st-view', role: 'group', 'aria-label': 'Chart view' });
    const head = el('div'), body = el('div'), tbl = el('div');
    c.append(el('div', { class: 'st-bar' }, [tabs, view]), head, body, tbl);
    const draw = () => {
      const [k, label, hint] = METRICS.find(m => m[0] === metric), fmt = k === 'prompts' || k === 'tools' || k === 'sessions' ? v => fmtN(Math.round(v)) : fmtN;
      tabs.replaceChildren(...METRICS.map(([mk, ml]) => { const b = el('button', { role: 'tab', 'aria-selected': String(mk === metric), class: mk === metric ? 'on' : '', text: ml }); b.onclick = () => { metric = mk; localStorage.setItem('devhub-metric', mk); draw(); }; return b; }));
      const canSplit = k === 'out' && byModel.keys.length > 1, m2 = canSplit ? mode : 'trend';
      view.replaceChildren(...(canSplit ? [['trend', 'Trend'], ['models', 'By model']].map(([v, t]) => { const b = el('button', { class: v === m2 ? 'on' : '', text: t }); b.onclick = () => { mode = v; localStorage.setItem('devhub-metric-mode', v); draw(); }; return b; }) : []));
      view.style.display = canSplit ? '' : 'none';
      const cur = d.totals.cur[k], prev = d.totals.prev[k], dd = prev ? Math.round(((cur - prev) / prev) * 100) : null;
      head.replaceChildren(el('div', { class: 'st-head' }, [el('span', { class: 'st-big', text: fmtN(cur) }),
        el('span', { class: 'vz-delta ' + (dd == null ? 'flat' : dd > 0 ? 'up' : dd < 0 ? 'down' : 'flat'), text: dd == null ? (cur ? 'new this period' : 'no activity') : dd > 300 ? `↑ ${Math.round(cur / prev)}× before` : `${dd >= 0 ? '↑' : '↓'} ${Math.abs(dd)}%` }),
        el('span', { class: 'st-sub' }, [el('span', { text: `${label.toLowerCase()} in the last ${days} days · ${fmtN(prev)} the ${days} days before` }), el('span', { class: 'st-hint', text: ` · ${hint}` })])]));
      const ps = Array.isArray(d.prevSeries) && d.prevSeries.length === d.series.length ? d.prevSeries.map(x => ({ date: x.date, v: x[k] || 0 })) : null;
      if (m2 === 'models') body.replaceChildren(el('div', { class: 'st-leg' }, byModel.keys.map((mk, i) => el('span', {}, [el('span', { class: 'vz-swatch', style: `background:${byModel.colors[i]}` }), el('span', { text: prettyModel(mk) })]))), columns(byModel.series, byModel.keys, byModel.colors, matchMedia('(max-width:600px)').matches ? { height: 260, width: 400 } : { height: 270 }));
      else body.replaceChildren(el('div', { class: 'st-leg' }, [el('span', {}, [el('i', { class: 'st-k' }), el('span', { text: `Last ${days} days` })]), ps ? el('span', {}, [el('i', { class: 'st-k prev' }), el('span', { text: `The ${days} days before` })]) : null]),
        trendChart(d.series.map(x => ({ date: x.date, v: x[k] || 0 })), ps, fmt, label));
      // table view: only days with activity, newest first
      const act = [...d.series].reverse().filter(x => x.prompts || x.tools || x.out || x.tokens);
      const det = el('details', { class: 'vz-table' }, [el('summary', { class: 'small', text: `Show as table · ${act.length} active day${act.length === 1 ? '' : 's'}${d.series.length - act.length ? ` (${d.series.length - act.length} quiet days hidden)` : ''}` })]);
      const t = el('table'); t.append(el('thead', {}, el('tr', {}, ['Date', 'Prompts', 'Tool calls', 'Output tokens', 'Tokens processed', 'Active sessions'].map((h, i) => el('th', { class: i ? 'num' : '', text: h })))));
      const tb = el('tbody'); for (const x of act) tb.append(el('tr', {}, [shortDate(x.date), fmtN(x.prompts), fmtN(x.tools), fmtN(x.out), fmtN(x.tokens), String(x.sessions)].map((v, i) => el('td', { class: i ? 'num' : '', text: v })))); t.append(tb); det.append(t);
      tbl.replaceChildren(act.length ? det : el('div', { class: 'small mute', text: 'No activity in this period.' }));
    };
    draw();
    return c;
  }
  // ---------- donut: share of a whole (≤5 slices, 2px gaps, legend with values) ----------
  function donut(items, colorOf, fmt = fmtN, centre = 'total') {
    const total = items.reduce((a, i) => a + i.v, 0), R = 58, SW = 18, C = 2 * Math.PI * R, S = 150;
    const s = sv('svg', { viewBox: `0 0 ${S} ${S}`, width: S, height: S, role: 'img', 'aria-label': 'Share by model' });
    s.append(sv('circle', { cx: S / 2, cy: S / 2, r: R, fill: 'none', stroke: css('--vz-empty'), 'stroke-width': SW }));
    let off = 0; const gap = items.length > 1 ? 2.5 : 0, list = el('div', { class: 'st-dl' });
    for (const it of items) {
      const len = total ? (it.v / total) * C : 0, col = colorOf(it.name);
      if (len > gap) { const a = sv('circle', { cx: S / 2, cy: S / 2, r: R, fill: 'none', stroke: col, 'stroke-width': SW, 'stroke-dasharray': `${len - gap} ${C - len + gap}`, 'stroke-dashoffset': String(-off), transform: `rotate(-90 ${S / 2} ${S / 2})` });
        hover(a, e => showTip(e, prettyModel(it.name), [{ color: col, value: fmt(it.v), label: `(${pct(it.v, total)}%)` }])); s.append(a); }
      off += len;
      const row = el('div', { class: 'st-dr' }, [el('i', { style: `background:${col}` }), el('span', { class: 'n', text: prettyModel(it.name), title: it.name }), el('span', { class: 'v', text: fmt(it.v) }), el('span', { class: 'p', text: pct(it.v, total) + '%' })]);
      hover(row, e => showTip(e, it.name, [{ color: col, value: fmt(it.v), label: `(${pct(it.v, total)}% of ${centre})` }])); list.append(row);
    }
    const t1 = sv('text', { x: S / 2, y: S / 2 + 2, 'text-anchor': 'middle', style: 'font-size:20px;font-weight:750;fill:var(--ink)' }); t1.textContent = fmt(total);
    const t2 = sv('text', { x: S / 2, y: S / 2 + 19, 'text-anchor': 'middle', class: 'vz-tick' }); t2.textContent = centre; s.append(t1, t2);
    return el('div', { class: 'st-donut' }, [s, list]);
  }
  const folderCell = f => { const p = String(f || '').replace(/^\/home\/[^/]+/, '~').replace(/\/+$/, ''), i = p.lastIndexOf('/'); return el('div', { class: 'st-f', title: f }, [el('b', { text: i >= 0 ? p.slice(i + 1) || p : p }), i > 0 ? el('span', { text: p.slice(0, i) }) : null]); };

  const STATUS = { critical: ['✕', 'Critical'], serious: ['▲', 'Serious'], warning: ['!', 'Warning'], info: ['i', 'Note'] };
  const card = (title, sub, body, extra) => { const c = el('section', { class: 'card vz-card' + (extra ? ' ' + extra : '') }); c.append(el('div', { class: 'vz-card-h' }, [el('h3', { text: title }), sub ? el('span', { class: 'small mute', text: sub }) : null])); c.append(...[].concat(body)); return c; };


  // ================= Security & risk command center (admin) =================
  const SEC_ST = { ...STATUS, ok: ['✓', 'OK'], unknown: ['?', 'Unknown'] }, SEC_ORDER = { critical: 0, serious: 1, warning: 2, unknown: 3, info: 4, ok: 5 };
  const secBand = s => s == null ? ['unknown', 'No data'] : s >= 85 ? ['good', 'Good'] : s >= 60 ? ['warn', 'Fair'] : s >= 35 ? ['serious', 'At risk'] : ['crit', 'Critical'];
  const BAND_IC = { good: '✓', warn: '!', serious: '▲', crit: '✕', unknown: '?' };
  const secRing = (score, size, stroke) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, [b] = secBand(score), p = score == null ? 0 : Math.max(0.02, score / 100);
    const w = el('div', { class: 'sc-ring sc-' + b, style: `width:${size}px;height:${size}px`, role: 'img', 'aria-label': `Security score ${score == null ? 'unknown' : score + ' of 100'}` });
    w.innerHTML = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/><circle class="sc-arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
    w.append(el('b', { text: score == null ? '–' : String(score) })); return w;
  };
  const secCount = list => { const n = { critical: 0, serious: 0, warning: 0 }; for (const s of list) for (const c of s.checks || []) if (c.status in n) n[c.status]++; return n; };
  const secChips = n => el('div', { class: 'sc-chips' }, ['critical', 'serious', 'warning'].map(k => el('span', { class: 'sc-chip ' + k + (n[k] ? '' : ' zero') }, [el('i', { text: SEC_ST[k][0], 'aria-hidden': 'true' }), el('b', { text: String(n[k]) }), el('span', { text: ' ' + SEC_ST[k][1].toLowerCase() })])));
  let lastSec = null;
  let secOpen = localStorage.getItem('devhub-sec-open') || '';
  function secCenter(fs, onRescan) {
    const wrap = el('div', { class: 'sc-root' });
    if (fs === 'loading') { wrap.append(el('div', { class: 'card vz-card small mute', text: 'Checking every server… (SSH, firewall, open ports, updates)' })); return wrap; }
    if (!fs || !fs.servers) { wrap.append(el('div', { class: 'card vz-card small mute', text: 'Could not run the security checks.' })); return wrap; }
    const list = fs.servers.slice().sort((a, b) => (a.score == null ? -1 : a.score) - (b.score == null ? -1 : b.score) || a.server.localeCompare(b.server));
    const [band, bandL] = secBand(fs.score), n = secCount(list), worst = list.find(s => s.score != null);
    const scanned = Math.round((Date.now() - fs.at) / 60e3), rb = el('button', { class: 'btn sc-rescan', text: 'Re-scan' });
    rb.onclick = async () => { rb.disabled = true; rb.textContent = 'Scanning…'; try { onRescan(await api('/api/fleet-security?fresh=1')); } catch (e) { rb.textContent = 'Failed — retry'; rb.disabled = false; } };
    wrap.append(el('section', { class: 'card vz-card sc-top' }, [secRing(fs.score, 132, 12),
      el('div', { class: 'sc-top-t' }, [el('div', { class: 'sc-eyebrow', text: 'Fleet security score' }),
        el('div', { class: 'sc-band sc-' + band }, [el('i', { text: BAND_IC[band], 'aria-hidden': 'true' }), el('span', { text: bandL })]),
        el('p', { class: 'sc-sub', text: `Average of ${list.filter(x => x.score != null).length} server${list.filter(x => x.score != null).length !== 1 ? 's' : ''}${list.some(x => x.score == null) ? ` (${list.filter(x => x.score == null).length} not reporting)` : ''}${worst && list.length > 1 ? ` · weakest: ${worst.server} (${worst.score})` : ''}` }), secChips(n)]),
      secChips(n), el('div', { class: 'sc-act' }, [rb, el('span', { class: 'small mute', text: scanned < 1 ? 'Scanned just now' : `Scanned ${scanned} min ago` })])]));
    const grid = el('div', { class: 'sc-grid' });
    for (const s of list) {
      const checks = (s.checks || []).slice().sort((a, b) => SEC_ORDER[a.status] - SEC_ORDER[b.status]), bad = checks.filter(c => SEC_ORDER[c.status] <= 3), okN = checks.filter(c => c.status === 'ok').length;
      const [b, bl] = secBand(s.score), open = secOpen === s.server;
      const c = el('section', { class: 'card sc-card' + (open ? ' open' : '') + (s.ok === false && !s.old ? ' off' : '') });
      const head = el('button', { class: 'sc-head', 'aria-expanded': String(open) }, [secRing(s.score, 54, 6),
        el('div', { class: 'sc-name' }, [el('b', { text: s.server }), el('span', { class: 'sc-band sm sc-' + b }, [el('i', { text: BAND_IC[b], 'aria-hidden': 'true' }), el('span', { text: s.ok === false ? (s.old ? 'Needs update' : 'Offline') : bl })]),
          el('span', { class: 'small mute', text: s.ok === false ? '' : `${bad.length ? bad.length + ' to fix' : 'Nothing to fix'} · ${okN} passed` })]),
        el('span', { class: 'sc-chev', 'aria-hidden': 'true', text: '›' })]);
      head.onclick = () => { secOpen = open ? '' : s.server; localStorage.setItem('devhub-sec-open', secOpen); onRescan(fs); };
      c.append(head);
      if (!open) {
        const top = el('ul', { class: 'sc-top3' }); for (const k of bad.slice(0, 3)) top.append(el('li', { class: k.status }, [el('i', { text: SEC_ST[k.status][0], 'aria-hidden': 'true' }), el('span', { text: k.title })]));
        if (bad.length > 3) top.append(el('li', { class: 'more', text: `+${bad.length - 3} more` }));
        if (!bad.length) top.append(el('li', { class: 'ok' }, [el('i', { text: '✓', 'aria-hidden': 'true' }), el('span', { text: 'All checks passed' })]));
        c.append(top);
      } else {
        const cats = [...new Set(checks.map(k => k.cat))], body = el('div', { class: 'sc-detail' });
        for (const cat of ['SSH', 'Network', 'Updates', 'Files', 'DevHub', ...cats].filter((x, i, a) => cats.includes(x) && a.indexOf(x) === i)) {
          const g = el('div', { class: 'sc-grp' }, el('h4', { text: cat === 'Files' ? 'Files & secrets' : cat === 'Network' ? 'Firewall & open ports' : cat }));
          for (const k of checks.filter(x => x.cat === cat)) g.append(el('div', { class: 'sc-row ' + k.status }, [
            el('span', { class: 'sc-st' }, [el('i', { text: SEC_ST[k.status][0], 'aria-hidden': 'true' }), el('span', { text: SEC_ST[k.status][1] })]),
            el('div', { class: 'sc-rt' }, [el('b', { text: k.title }), k.detail ? el('span', { class: 'small mute', text: k.detail }) : null, k.fix ? el('div', { class: 'sc-fix' }, [el('span', { text: 'How to fix' }), el('code', { text: k.fix })]) : null])]));
          body.append(g);
        }
        c.append(body, el('p', { class: 'small mute sc-note', text: 'Read-only checks · no changes are made to the server. Cloud firewalls and root-only logs are not visible.' }));
      }
      grid.append(c);
    }
    wrap.append(grid); return wrap;
  }

  // ================= Daily summary (everyone) + Team usage (admin) =================
  const istDayC = t => new Date(+t + 5.5 * 3600e3).toISOString().slice(0, 10);
  const dayLabel = (k, today) => k === today ? 'Today' : k === istDayC(Date.parse(today + 'T12:00:00+05:30') - 864e5) ? 'Yesterday' : new Date(k + 'T12:00:00+05:30').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  let dgUser = null, dgDay = null;
  function copyBtn(text) { const b = el('button', { class: 'btn ghost dg-copy', title: 'Copy this prompt', text: 'Copy' }); b.onclick = () => navigator.clipboard.writeText(text).then(() => { b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1200); }); return b; }
  async function digestCard(members) {
    const c = el('section', { class: 'card vz-card dg' });
    const body = el('div', { class: 'dg-body' });
    const today = istDayC(Date.now()); dgDay ||= today; dgUser ||= ME.username;
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => istDayC(Date.now() - i * 864e5));
    const daySel = el('select', { class: 'sel', title: 'Day' }); for (const k of days) { const o = el('option', { value: k, text: dayLabel(k, today) }); if (k === dgDay) o.selected = true; daySel.append(o); }
    const ctrls = el('div', { class: 'dg-ctrl' }, [daySel]);
    let userSel = null;
    if (isAdm() && members) { userSel = el('select', { class: 'sel', title: 'Team member' }); for (const m of members) { const o = el('option', { value: m.username, text: m.username + (m.series[m.series.length - 1] ? ` · ${m.series[m.series.length - 1]} today` : '') }); if (m.username === dgUser) o.selected = true; userSel.append(o); } ctrls.prepend(userSel); }
    const gen = el('button', { class: 'btn pri' }); ctrls.append(gen);
    c.append(el('div', { class: 'vz-card-h' }, [el('div', {}, [el('h3', { text: '✨ Daily summary' }), el('div', { class: 'small mute', text: 'What Claude did, the highlights, and how to write even better prompts' })]), ctrls]), body);
    const load = async () => {
      body.replaceChildren(el('div', { class: 'small mute', text: 'Loading…' }));
      let r; try { r = await api(`/api/digest?user=${encodeURIComponent(dgUser)}&date=${dgDay}`); } catch (e) { body.replaceChildren(el('div', { class: 'small mute', text: e.message })); return; }
      const d = r.digest, who = dgUser === ME.username ? 'You' : dgUser;
      gen.textContent = d && !d.empty ? '↻ Rewrite' : '✨ Write summary'; gen.disabled = !r.runs.length || r.generating;
      if (r.generating) gen.textContent = 'Writing…';
      const out = [];
      if (!r.runs.length) out.push(el('div', { class: 'dg-empty' }, [el('b', { text: `${who} gave Claude no tasks ${dayLabel(dgDay, r.today).toLowerCase() === 'today' ? 'today' : 'on ' + dayLabel(dgDay, r.today)} yet.` }), el('div', { class: 'small mute', text: 'Runs started from the portal (any server) show up here, and a summary is written automatically every evening at 8:30 PM.' })]));
      else if (!d || d.empty) out.push(el('div', { class: 'dg-empty' }, [el('b', { text: `${r.runs.length} task${r.runs.length > 1 ? 's' : ''} so far — no summary yet.` }), el('div', { class: 'small mute', text: 'Press “Write summary” (takes ~20-40 s), or wait for the automatic one at 8:30 PM.' })]));
      else {
        const s = d.stats || {};
        out.push(el('div', { class: 'dg-head' }, [el('div', { class: 'dg-hl', text: d.headline }),
          el('div', { class: 'dg-chips' }, [el('span', { class: 'pill', text: `${s.runs} runs` }), s.failed ? el('span', { class: 'pill err', text: `${s.failed} failed` }) : null, s.cost ? el('span', { class: 'pill', text: '$' + s.cost }) : null,
            ...(s.servers || []).map(x => el('span', { class: 'pill', text: '🖥 ' + x })), el('span', { class: 'pill dg-score ' + (d.promptScore >= 8 ? 'ok' : d.promptScore >= 5 ? 'mid' : 'low'), title: 'How clear and specific the prompts were', text: `Prompt score ${d.promptScore}/10` })])]));
        const cols = el('div', { class: 'dg-cols' });
        cols.append(el('div', {}, [el('div', { class: 'dg-t', text: '✅ Highlights' }), el('ul', { class: 'dg-ul' }, d.highlights.map(h => el('li', { text: h }))),
          d.issues && d.issues.length ? el('div', {}, [el('div', { class: 'dg-t', text: '⚠️ Needs follow-up' }), el('ul', { class: 'dg-ul warn' }, d.issues.map(h => el('li', { text: h })))]) : null]));
        const sg = el('div', {}, [el('div', { class: 'dg-t', text: '💡 Write better prompts' })]);
        for (const x of d.suggestions || []) sg.append(el('div', { class: 'dg-sg' }, [el('div', { class: 'dg-tip', text: x.tip }),
          el('div', { class: 'dg-ba' }, [el('div', { class: 'dg-b' }, [el('span', { class: 'dg-lab', text: 'You wrote' }), el('div', { text: x.before })]),
            el('div', { class: 'dg-a' }, [el('div', { class: 'dg-lab2' }, [el('span', { class: 'dg-lab', text: 'Better' }), copyBtn(x.after)]), el('div', { text: x.after })])])]));
        cols.append(sg); out.push(cols);
        out.push(el('div', { class: 'small mute', style: 'margin-top:6px', text: `Written ${ago(d.at)}` }));
      }
      if (r.runs.length) {
        const det = el('details', { class: 'vz-table dg-runs' }, [el('summary', { class: 'small', text: `All ${r.runs.length} tasks` })]);
        const t = el('table', { class: 'vz-t' }); const tb = el('tbody');
        for (const j of r.runs.slice().reverse()) tb.append(el('tr', {}, [el('td', { class: 'small mute nowrap', text: new Date(j.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) }),
          el('td', {}, [el('div', { text: j.prompt }), el('div', { class: 'mono small mute', text: `${j.server} · ${j.cwd}` })]), el('td', {}, el('span', { class: 'pill ' + (j.status === 'failed' ? 'err' : j.status === 'running' ? 'busy' : 'live'), text: j.status }))]));
        t.append(tb); det.append(t); out.push(det);
      }
      body.replaceChildren(...out);
    };
    gen.onclick = async () => { gen.disabled = true; gen.textContent = 'Writing… (~30 s)'; try { await post('/api/digest', { user: dgUser, date: dgDay }); } catch (e) { toast(e.message); } load(); };
    daySel.onchange = () => { dgDay = daySel.value; load(); };
    if (userSel) userSel.onchange = () => { dgUser = userSel.value; load(); };
    load();
    return c;
  }
  function miniBars(values) {
    const W = 140, H = 28, n = values.length, max = Math.max(1, ...values), bw = W / n;
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'vz-spark', 'aria-hidden': 'true' });
    values.forEach((v, i) => s.append(sv('rect', { x: i * bw + 0.5, y: v ? H - Math.max(2, (v / max) * H) : H - 1, width: Math.max(1, bw - 1), height: v ? Math.max(2, (v / max) * H) : 1, rx: 1, fill: v ? css('--vz-1') : css('--vz-empty') })));
    return s;
  }
  function teamCard(tu) {
    const t = el('table', { class: 'vz-t team-t' });
    t.append(el('thead', {}, el('tr', {}, ['Member', 'Prompts', 'Active days', `Last ${tu.days.length} days`, 'Servers', 'Main folders', 'Last active', ''].map((h, i) => el('th', { class: i === 1 || i === 2 ? 'num' : '', text: h })))));
    const tb = el('tbody');
    const top = Math.max(1, ...tu.members.map(m => m.prompts));
    for (const m of tu.members) {
      const todayN = m.series[m.series.length - 1];
      const btn = el('button', { class: 'btn ghost', title: 'Open this person’s daily summary', text: '✨ Summary' });
      btn.onclick = e => { e.stopPropagation(); dgUser = m.username; dgDay = tu.today; const dc = document.querySelector('.dg'); if (dc) { const s = dc.querySelector('.dg-ctrl select'); if (s && s.options.length && [...s.options].some(o => o.value === m.username)) { s.value = m.username; s.dispatchEvent(new Event('change')); } dc.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
      const tr = el('tr', {}, [
        el('td', {}, [el('div', { class: 'tm-n' }, [el('span', { class: 'tm-av', text: m.username.slice(0, 1).toUpperCase() }), el('div', {}, [el('b', { text: m.username }), el('div', { class: 'small mute', text: m.kind + (m.disabled ? ' · disabled' : '') + (todayN ? ` · ${todayN} today` : '') })])])]),
        el('td', { class: 'num' }, [el('b', { text: fmtN(m.prompts) }), el('div', { class: 'vz-thin', style: 'margin-top:4px' }, el('div', { style: `width:${Math.max(2, (m.prompts / top) * 100)}%` }))]),
        el('td', { class: 'num', text: `${m.activeDays}/${tu.days.length}` }),
        el('td', {}, miniBars(m.series)),
        el('td', { class: 'small' }, m.servers.length ? m.servers.slice(0, 3).map(s => el('span', { class: 'pill', style: 'margin:0 4px 3px 0', text: `${s.name} ${s.n}` })) : el('span', { class: 'mute', text: '—' })),
        el('td', { class: 'mono small mute' }, m.folders.length ? m.folders.map(f => el('div', { text: f.folder })) : '—'),
        el('td', { class: 'small nowrap', text: m.last ? ago(m.last) : 'never' }),
        el('td', {}, btn)]);
      tr.classList.add('click'); tr.onclick = () => go('audit', m.username);
      tb.append(tr);
    }
    t.append(tb);
    // prompts per day, stacked by member (top 4 + other)
    const topM = tu.members.filter(m => m.prompts).slice(0, 4).map(m => m.username);
    const slot = ['--vz-1', '--vz-2', '--vz-3', '--vz-4'].map(css), keys = [...topM, ...(tu.members.filter(m => m.prompts).length > 4 ? ['Other'] : [])];
    const colors = keys.map((k, i) => (k === 'Other' ? css('--vz-other') : slot[i]));
    const series = tu.days.map((date, i) => { const v = {}; for (const m of tu.members) { if (!m.series[i]) continue; const k = topM.includes(m.username) ? m.username : 'Other'; v[k] = (v[k] || 0) + m.series[i]; } return { date, v }; });
    const legend = el('div', { class: 'vz-legend' }, keys.map((k, i) => el('span', { class: 'vz-li' }, [el('span', { class: 'vz-swatch', style: `background:${colors[i]}` }), el('span', { text: k })])));
    return el('div', { class: 'vz-grid2 wide' }, [
      card('Team usage', `${tu.totals.prompts} prompts · ${tu.totals.activeToday}/${tu.totals.members} active today · all servers · click a row for activity`, el('div', { class: 'vz-scroll' }, t)),
      card('Prompts per day', 'by team member (India time)', keys.length ? [legend, columns(series, keys, colors, { height: 250, width: 440, fmt: v => String(Math.round(v)) })] : el('div', { class: 'empty', text: 'No prompts in this period.' }))]);
  }
  const st = document.createElement('style');
  st.textContent = `.dg{border-color:rgba(var(--acc-rgb),.35);background:linear-gradient(180deg,rgba(var(--acc-rgb),.05),var(--card) 140px)}
.dg .vz-card-h{align-items:flex-start;flex-wrap:wrap}.dg-ctrl{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.dg-empty{padding:14px 2px;display:flex;flex-direction:column;gap:4px}.dg-head{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}
.dg-hl{font-size:16.5px;font-weight:600;letter-spacing:-.01em;line-height:1.4}.dg-chips{display:flex;gap:6px;flex-wrap:wrap}
.dg-score.ok{background:var(--ok-bg);color:var(--ok-ink)}.dg-score.mid{background:var(--warn-bg);color:var(--warn-ink)}.dg-score.low{background:var(--bad-bg);color:var(--bad-ink)}
.dg-cols{display:grid;grid-template-columns:1fr 1.25fr;gap:22px}@media(max-width:1000px){.dg-cols{grid-template-columns:1fr}}
.dg-t{font-weight:650;font-size:13px;margin:4px 0 8px;color:var(--ink)}.dg-ul{margin:0 0 12px;padding-left:18px;line-height:1.6}.dg-ul li{margin:3px 0}.dg-ul.warn li::marker{color:var(--warn)}
.dg-sg{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px;background:var(--card)}.dg-tip{font-size:13.5px;margin-bottom:8px}
.dg-ba{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12.5px}@media(max-width:700px){.dg-ba{grid-template-columns:1fr}}
.dg-b,.dg-a{border-radius:9px;padding:8px 10px;white-space:pre-wrap;overflow-wrap:anywhere}.dg-b{background:var(--del);color:var(--del-ink)}.dg-a{background:var(--add);color:var(--add-ink)}
.dg-lab{display:block;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;opacity:.75;margin-bottom:3px}.dg-lab2{display:flex;justify-content:space-between;align-items:center}
.dg-copy{padding:1px 8px!important;min-height:0!important;font-size:11px!important}.dg-runs{margin-top:10px}
.tm-n{display:flex;gap:10px;align-items:center}.tm-av{width:30px;height:30px;border-radius:50%;background:var(--acc-bg);color:var(--acc2);display:grid;place-items:center;font-weight:700;flex:none}
.team-t td{vertical-align:middle}.team-t td.mono div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:230px}.team-t td:first-child,.team-t td:first-child .small{white-space:nowrap}.vz-sec{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--dim);margin:14px 2px -4px;display:flex;align-items:center;gap:10px}.vz-sec::after{content:"";flex:1;height:1px;background:var(--line)}
.vz-quick{display:flex;gap:8px;flex-wrap:wrap}
.vz-root{gap:16px!important}
.vz-hero{position:relative;overflow:hidden;border-radius:22px;padding:24px 26px 20px;background:radial-gradient(120% 140% at 100% 0%,rgba(var(--acc-rgb),.16) 0%,transparent 55%),radial-gradient(90% 120% at 0% 100%,rgba(37,125,224,.07) 0%,transparent 60%),linear-gradient(180deg,#fff,#fdfbf7);border:1px solid rgba(var(--acc-rgb),.16);box-shadow:0 1px 2px rgba(60,50,30,.04),0 18px 40px -28px rgba(var(--acc-rgb),.45)}
.vz-hero-top{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap}
.vz-eyebrow{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--acc2);background:rgba(var(--acc-rgb),.1);padding:4px 10px;border-radius:999px;margin-bottom:10px}
.vz-hero h1{margin:0;font-size:30px!important;font-weight:750;letter-spacing:-.03em;line-height:1.15}
.vz-hero-sub{margin:8px 0 0;display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:var(--mute);font-size:13.5px}
.vz-srv{display:inline-flex;align-items:center;gap:7px;font-weight:600;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:999px;padding:3px 10px 3px 8px}
.vz-dot{width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 3px var(--ok-bg)}
.vz-upd{font-size:12px;color:var(--dim)}
.vz-filters{flex-direction:column;align-items:flex-end!important;gap:8px!important}
.vz-hero .vz-seg{border:0!important;background:color-mix(in srgb,var(--ink) 6%,transparent)!important;border-radius:12px;padding:3px;gap:2px;display:inline-flex}
.vz-hero .vz-seg button{border-radius:9px;padding:7px 14px;font-weight:550}
.vz-hero .vz-seg button.on{background:var(--card)!important;color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.1)}
.vz-hero .vz-quick{margin:20px 0 0!important;padding:16px 0 0!important;border-top:1px dashed rgba(var(--acc-rgb),.22)}
.vz-quick .btn{display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:8px 15px;background:var(--card);border:1px solid var(--line);font-weight:550;transition:transform .15s,box-shadow .15s,border-color .15s}
.vz-quick .btn .i{width:16px;height:16px;color:var(--acc2)}
.vz-quick .btn:hover{transform:translateY(-1px);border-color:rgba(var(--acc-rgb),.4);box-shadow:0 6px 16px -10px rgba(var(--acc-rgb),.6)}
.vz-quick .btn.pri{background:linear-gradient(180deg,color-mix(in srgb,var(--acc) 85%,#fff),var(--acc));border-color:transparent;color:#fff;box-shadow:0 8px 20px -10px rgba(var(--acc-rgb),.9)}
.vz-quick .btn.pri .i{color:#fff}
.vz-quick .btn:focus-visible,.vz-seg button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.vz-sec{font-size:17px!important;font-weight:700!important;text-transform:none!important;letter-spacing:-.01em!important;color:var(--ink)!important;margin:18px 2px 0!important;gap:10px!important;align-items:baseline!important}
.vz-sec small{font-size:12.5px;font-weight:500;color:var(--dim)}
.vz-sec::after{display:none}
.vz-root .card{border-radius:18px;border-color:rgba(0,0,0,.05);box-shadow:0 1px 2px rgba(60,50,30,.04),0 10px 30px -22px rgba(60,50,30,.35);transition:box-shadow .2s,transform .2s}
.vz-root .card:hover{box-shadow:0 1px 2px rgba(60,50,30,.05),0 16px 36px -22px rgba(60,50,30,.45)}
.vz-card-h h3{font-size:15.5px!important;font-weight:650;letter-spacing:-.01em}
.vz-tiles{gap:14px!important}
.vz-tile{padding:16px 18px!important;display:flex;flex-direction:column;gap:6px}
.vz-tile:hover{transform:translateY(-2px)}
.vz-tile-l{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:550;color:var(--mute)}
.vz-tile-ic{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:rgba(var(--acc-rgb),.1);color:var(--acc2);flex:none}.vz-tile-ic .i{width:16px;height:16px}
.vz-tile-v{font-size:30px!important;font-weight:750;letter-spacing:-.03em;font-variant-numeric:tabular-nums;margin:2px 0 0}
.vz-tile-row{align-items:center!important}
.vz-delta{display:inline-flex;align-items:center;font-size:11.5px!important;font-weight:600;padding:3px 8px;border-radius:999px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.vz-delta.up{background:var(--ok-bg);color:var(--ok-ink)}.vz-delta.down{background:var(--warn-bg);color:var(--warn-ink)}.vz-delta.flat{background:none;padding:3px 0;color:var(--mute);font-weight:500;white-space:normal}
.vz-alert{border-radius:14px!important}
.dg{border:1px solid rgba(var(--acc-rgb),.22)!important}
.vz-t th{font-size:11.5px;font-weight:650;text-transform:uppercase;letter-spacing:.05em;color:var(--dim)}
.vz-t tbody tr{transition:background .15s}.vz-t tbody tr.click:hover{background:var(--hover)}
.rn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px;align-items:start}
.rn-c{display:flex;flex-direction:column;gap:12px;padding:16px!important;border-radius:20px!important}
.rn-h{display:flex;align-items:center;gap:9px;min-width:0}.rn-n{font-size:15px}.rn-cnt{margin-left:auto;font-size:12.5px;color:var(--mute);white-space:nowrap}
.rn-dot{width:9px;height:9px;border-radius:50%;background:var(--dim);flex:none}
.rn-c.busy .rn-dot{background:var(--ok);box-shadow:0 0 0 3px var(--ok-bg);animation:rnP 2s ease-in-out infinite}.rn-c.off .rn-dot{background:var(--bad)}
@keyframes rnP{50%{box-shadow:0 0 0 6px transparent}}
.rn-done{border-radius:14px;padding:12px 14px;background:var(--card2)}.rn-c.busy .rn-done{background:var(--acc-bg)}.rn-c.off .rn-done{background:var(--bad-bg)}
.rn-big{font-size:19px;font-weight:700;letter-spacing:-.01em}.rn-sm{font-size:12.5px;color:var(--mute);margin-top:2px}
.rn-list{display:flex;flex-direction:column}
.rn-r{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;row-gap:7px;padding:11px 6px;border-top:1px solid var(--line)}
.rn-list>.rn-r:first-child{border-top:0}
.rn-r.click{cursor:pointer}.rn-r.click:hover,.rn-r.click:focus-visible{background:var(--soft);outline:none}
.rn-t{font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rn-m{font-size:12px;color:var(--mute);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rn-step{font-size:12px;color:var(--ink);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rn-e{display:flex;flex-direction:column;align-items:flex-end;gap:2px;text-align:right}.rn-e b{font-size:14px;white-space:nowrap}.rn-s{font-size:11.5px;color:var(--mute);white-space:nowrap}
.rn-pill{font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:999px;background:var(--card2);color:var(--mute);white-space:nowrap}.rn-pill.warn{background:var(--warn-bg);color:var(--warn-ink)}
.rn-bar{grid-column:1/-1;height:5px;border-radius:99px;background:var(--line);overflow:hidden}
.rn-bar i{display:block;height:100%;border-radius:99px;background:var(--acc);transition:width .4s}
.rn-r.waiting .rn-bar i{background:var(--dim)}
.rn-bar.ind i{width:35%;animation:rnI 1.6s ease-in-out infinite}.rn-r.late .rn-bar i{background:#d49b2a}
@keyframes rnI{0%{transform:translateX(-100%)}100%{transform:translateX(290%)}}
.rn-idle>summary{cursor:pointer;font-size:12.5px;color:var(--mute);padding:4px 2px}.rn-idle[open]>summary{margin-bottom:4px}
.rn-foot{font-size:11.5px;color:var(--dim)}
@media(max-width:900px){.rn-grid{grid-template-columns:minmax(0,1fr);gap:12px}.rn-big{font-size:17px}}
@media(prefers-reduced-motion:reduce){.rn-c.busy .rn-dot,.rn-bar.ind i{animation:none}}
.vz-root{--vz-prev:#b5afa4}
@media(max-width:600px){
.vz-root .vz-card-h{flex-direction:column!important;align-items:flex-start!important;gap:2px!important}.vz-root .vz-card-h h3{white-space:nowrap}
.vz-hero .vz-quick{display:grid!important;grid-template-columns:repeat(3,1fr);gap:8px!important;overflow:visible!important;flex-wrap:nowrap}
.vz-hero .vz-quick .btn{flex-direction:column;justify-content:center;gap:5px;padding:11px 4px!important;border-radius:16px!important;font-size:12px;line-height:1.15;text-align:center;white-space:normal;min-width:0;width:auto}
.vz-hero .vz-quick .btn .i{width:19px;height:19px}
.vz-root table.vz-t:not(.team-t),.vz-root table.vz-t:not(.team-t) tbody{display:block;width:100%}.vz-root table.vz-t:not(.team-t) thead{display:none}
.vz-root table.vz-t:not(.team-t) tr{display:flex;flex-wrap:wrap;align-items:center;gap:3px 14px;padding:11px 2px;border-bottom:1px solid var(--line)}.vz-root table.vz-t:not(.team-t) tbody tr:last-child{border-bottom:0}
.vz-root table.vz-t:not(.team-t) td{display:block;border:0!important;padding:0!important;text-align:left!important;width:auto!important;max-width:100%}
.vz-root table.vz-t:not(.team-t) td:first-child{flex:1 1 100%;min-width:0}
.vz-root table.vz-t:not(.team-t) td:not(:first-child){font-size:12.5px;color:var(--mute)}.vz-root table.vz-t:not(.team-t) td:not(:first-child) b{color:var(--ink)}
.vz-root table.vz-t:not(.team-t) td[data-label]:not(:first-child)::before{content:attr(data-label) " ";color:var(--dim);font-size:11px;text-transform:uppercase;letter-spacing:.04em;margin-right:2px}
.vz-root table.vz-t:not(.team-t) td[data-label=""]{flex:1 1 100%}.vz-root table.vz-t:not(.team-t) td[data-label=""] .vz-thin{width:100%}
.vz-root table.vz-t:not(.team-t) td.mono div,.vz-root table.vz-t:not(.team-t) td div{max-width:100%!important}
.vz-root table.vz-t:not(.team-t) td:first-child .st-f b,.vz-root table.vz-t:not(.team-t) td:first-child>b{white-space:normal}
.sc-top{display:grid!important;grid-template-columns:auto 1fr;align-items:center}.sc-top .sc-ring{width:88px!important;height:88px!important}.sc-top .sc-ring svg{width:88px;height:88px}.sc-top .sc-ring b{font-size:23px}
.sc-top .sc-chips,.sc-act{grid-column:1/-1}.sc-top-t{min-width:0}.sc-top-t .sc-chips{display:none}.sc-top>.sc-chips{display:flex!important;margin:0}
}
.sc-top>.sc-chips{display:none}.sc-root{display:flex;flex-direction:column;gap:14px}.sc-top{display:flex;align-items:center;gap:22px;flex-wrap:wrap;padding:20px 22px!important;background:linear-gradient(135deg,var(--card) 55%,var(--card2))}
.sc-ring{position:relative;flex:none;display:grid;place-items:center}.sc-ring svg{position:absolute;inset:0}.sc-ring b{position:relative;font-size:30px;font-weight:750;letter-spacing:-.03em;color:var(--ink);font-variant-numeric:tabular-nums}.sc-card .sc-ring b{font-size:16px}
.sc-arc{transition:stroke-dasharray .6s ease}.sc-good .sc-arc{stroke:var(--st-good)}.sc-warn .sc-arc{stroke:var(--st-warn)}.sc-serious .sc-arc{stroke:var(--st-serious)}.sc-crit .sc-arc{stroke:var(--st-crit)}.sc-unknown .sc-arc{stroke:var(--dim)}
.sc-top-t{flex:1;min-width:220px;display:flex;flex-direction:column;gap:6px}.sc-eyebrow{font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.08em;color:var(--dim)}.sc-sub{margin:0;color:var(--mute);font-size:13.5px}
.sc-band{display:inline-flex;align-items:center;gap:8px;font-size:22px;font-weight:700;color:var(--ink)}.sc-band i{font-style:normal;display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;font-size:13px;color:#fff;background:var(--dim)}.sc-band.sm{font-size:13px;font-weight:600;gap:6px}.sc-band.sm i{width:17px;height:17px;font-size:10px}
.sc-band.sc-good i{background:var(--st-good)}.sc-band.sc-warn i{background:var(--st-warn);color:#3b2a00}.sc-band.sc-serious i{background:var(--st-serious)}.sc-band.sc-crit i{background:var(--st-crit)}
.sc-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}.sc-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px 4px 5px;border-radius:999px;background:var(--card2);border:1px solid var(--line);font-size:12.5px;color:var(--mute)}.sc-chip b{color:var(--ink)}.sc-chip.zero{opacity:.55}
.sc-chip i,.sc-top3 i,.sc-st i{font-style:normal;display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;font-size:10px;font-weight:700;color:#fff;flex:none}
.critical>i,.sc-st i{background:var(--st-crit)}.serious>i{background:var(--st-serious)}.warning>i{background:var(--st-warn);color:#3b2a00!important}.info>i,.unknown>i{background:var(--dim)}.ok>i{background:var(--st-good)}
.sc-row.critical .sc-st i{background:var(--st-crit)}.sc-row.serious .sc-st i{background:var(--st-serious)}.sc-row.warning .sc-st i{background:var(--st-warn);color:#3b2a00}.sc-row.info .sc-st i,.sc-row.unknown .sc-st i{background:var(--dim)}.sc-row.ok .sc-st i{background:var(--st-good)}
.sc-act{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.sc-rescan{min-height:38px}
.sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}.sc-card{padding:0!important;overflow:hidden;transition:box-shadow .2s,transform .2s}.sc-card:hover{box-shadow:0 8px 24px rgba(60,40,20,.09)}.sc-card.open{grid-column:1/-1}.sc-card.off{border-color:var(--st-crit)}
.sc-head{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:14px;padding:14px 16px;cursor:pointer}.sc-head:focus-visible{outline:2px solid var(--acc);outline-offset:-2px;border-radius:14px}.sc-head:hover{background:var(--hover)}
.sc-name{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.sc-name>b{font-size:15.5px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sc-chev{font-size:22px;color:var(--dim);transition:transform .2s}.sc-card.open .sc-chev{transform:rotate(90deg)}
.sc-top3{list-style:none;margin:0;padding:2px 16px 14px;display:flex;flex-direction:column;gap:7px}.sc-top3 li{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--ink);line-height:1.35}.sc-top3 li.more{color:var(--dim);padding-left:26px}
.sc-detail{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:4px 22px;padding:4px 18px 8px;border-top:1px solid var(--line)}.sc-grp h4{margin:14px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:var(--dim)}
.sc-row{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.sc-row:last-child{border-bottom:0}.sc-st{flex:none;width:86px;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--mute);align-self:flex-start}
.sc-rt{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:13.5px}.sc-rt b{color:var(--ink);font-weight:600}.sc-fix{margin-top:4px;display:flex;flex-direction:column;gap:3px}.sc-fix span{font-size:11px;font-weight:650;color:var(--acc);text-transform:uppercase;letter-spacing:.05em}.sc-fix code{display:block;background:var(--card2);border:1px solid var(--line);border-radius:8px;padding:6px 9px;font-size:12px;white-space:pre-wrap;word-break:break-word;color:var(--ink)}
.sc-row.ok .sc-rt b{font-weight:500;color:var(--mute)}.sc-note{padding:0 18px 14px;margin:0}
@media(max-width:600px){.sc-top{gap:14px;padding:16px!important}.sc-top .sc-ring{width:100px!important;height:100px!important}.sc-top .sc-ring svg{width:100px;height:100px}.sc-ring b{font-size:24px}.sc-act{flex-direction:row;align-items:center;width:100%;justify-content:space-between}.sc-detail{grid-template-columns:1fr;padding:2px 14px 6px}.sc-st{width:auto}.sc-st span{display:none}.sc-band{font-size:19px}}
@media(prefers-reduced-motion:reduce){.sc-arc,.sc-card,.sc-chev{transition:none}}
.st-card{padding:20px 22px 16px!important;border-radius:22px!important;display:flex;flex-direction:column;gap:14px}
.st-ins{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.st-in{display:flex;gap:10px;align-items:flex-start;background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:11px 13px;min-width:0}
.st-in-i{width:30px;height:30px;flex:none;border-radius:10px;display:grid;place-items:center;font-size:15px;background:rgba(var(--acc-rgb),.1)}
.st-in b{display:block;font-size:13.5px;font-weight:650;line-height:1.3}.st-in span{display:block;font-size:12px;color:var(--mute);line-height:1.35;margin-top:2px}
.st-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
.st-tabs{display:flex;gap:4px;background:var(--card2);border:1px solid var(--line);border-radius:999px;padding:3px;overflow-x:auto;scrollbar-width:none;max-width:100%}.st-tabs::-webkit-scrollbar{display:none}
.st-tabs button{all:unset;cursor:pointer;font-size:12.5px;font-weight:600;color:var(--mute);padding:6px 13px;border-radius:999px;white-space:nowrap;transition:background .15s,color .15s}
.st-tabs button:hover{color:var(--ink);background:var(--hover)}.st-tabs button.on{background:var(--ink);color:var(--bg)}
.st-tabs button:focus-visible,.st-view button:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.st-view{display:flex;gap:2px;border:1px solid var(--line);border-radius:10px;padding:2px}.st-view button{all:unset;cursor:pointer;font-size:12px;color:var(--mute);padding:4px 10px;border-radius:8px}.st-view button.on{background:var(--card2);color:var(--ink);font-weight:600}
.st-head{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.st-big{font-size:34px;font-weight:750;letter-spacing:-.03em;font-variant-numeric:tabular-nums;line-height:1.1}
.st-sub{font-size:12.5px;color:var(--mute)}
.st-leg{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--mute)}.st-leg span{display:inline-flex;align-items:center;gap:6px}
.st-k{width:18px;height:0;border-top:2.5px solid var(--acc);border-radius:2px}.st-k.prev{border-top:2px dashed var(--vz-prev)}
.st-wrap{position:relative;touch-action:pan-y}.st-wrap svg{width:100%;height:auto;display:block;overflow:visible}
.st-x{stroke:var(--ink);stroke-opacity:.22;stroke-width:1}.st-dot{fill:var(--acc);stroke:var(--vz-surface);stroke-width:2}.st-pdot{fill:var(--vz-surface);stroke:var(--vz-prev);stroke-width:2}
.st-hl{opacity:0;transition:opacity .1s}.st-wrap.hov .st-hl{opacity:1}
.st-donut{display:flex;align-items:center;gap:22px;flex-wrap:wrap}.st-donut svg{flex:none}
.st-dl{flex:1;min-width:180px;display:flex;flex-direction:column;gap:9px}
.st-dr{display:grid;grid-template-columns:10px minmax(0,1fr) auto auto;gap:9px;align-items:center;font-size:13px;padding:3px 4px;border-radius:8px}.st-dr:hover{background:var(--hover)}
.st-dr i{width:10px;height:10px;border-radius:3px}.st-dr .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.st-dr .v{font-variant-numeric:tabular-nums;color:var(--mute);font-size:12px}.st-dr .p{font-weight:650;font-variant-numeric:tabular-nums;min-width:38px;text-align:right}
.st-f{display:flex;flex-direction:column;gap:2px;min-width:0}.st-f b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.st-f span{font:11.5px ui-monospace,monospace;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vz-t td.st-fc{max-width:230px}
@media(max-width:900px){.st-card{padding:16px 14px 12px!important}.st-ins{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0 -14px;padding:0 14px}.st-ins::-webkit-scrollbar{display:none}.st-in{flex:0 0 78%;scroll-snap-align:start}.st-hint{display:none}.st-big{font-size:28px}.st-bar{gap:8px}}
.vz-fold{border-radius:18px}.vz-fold>summary{list-style:none;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:14px 44px 14px 16px;background:var(--card);border-radius:18px;box-shadow:0 1px 2px rgba(60,50,30,.05),0 6px 18px -12px rgba(60,50,30,.2);position:relative;-webkit-tap-highlight-color:transparent}
.vz-fold>summary::-webkit-details-marker{display:none}
.vz-fold>summary::after{content:"";position:absolute;right:18px;top:50%;width:9px;height:9px;border-right:2px solid var(--dim);border-bottom:2px solid var(--dim);transform:translateY(-70%) rotate(45deg);transition:transform .2s}
.vz-fold[open]>summary::after{transform:translateY(-30%) rotate(-135deg)}
.vz-fold>summary .vz-sec{margin:0!important}.vz-fold-h{font-size:12.5px;color:var(--mute)}
.vz-fold[open]{display:flex;flex-direction:column;gap:16px}
.vz-fold>summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.vz-fleet-c{border-radius:14px!important;transition:transform .15s,box-shadow .15s}.vz-fleet-c:hover{transform:translateY(-1px);box-shadow:0 8px 20px -14px rgba(60,50,30,.4)}
@media(max-width:900px){
  .vz-hero{padding:18px 16px 14px;border-radius:20px}
  .vz-hero h1{font-size:23px!important}
  .vz-eyebrow{margin-bottom:8px;font-size:10.5px}
  .vz-hero-sub{font-size:12.5px;gap:8px}
  .vz-hero-top{gap:14px}
  .vz-filters{align-items:stretch!important;width:100%}
  .vz-hero .vz-seg{display:flex!important;width:100%}
  .vz-hero .vz-seg button{flex:1 1 0!important;padding:8px 4px!important;font-size:13px!important;min-width:0}
  .vz-hero .vz-quick{margin:14px -16px 0!important;padding:14px 16px 2px!important}
  .vz-sec{font-size:16px!important;margin:12px 2px 0!important}
  .vz-tile{padding:14px!important;gap:4px}
  .vz-tile-ic{width:26px;height:26px;border-radius:9px}.vz-tile-l{font-size:12px;gap:7px}
  .vz-tile-v{font-size:24px!important}
  .vz-tile .vz-spark{display:none}
}
.mw{display:flex;flex-direction:column;gap:14px}.mw-hero{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;background:linear-gradient(120deg,rgba(var(--acc-rgb),.10),transparent 70%),var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px}
.mw-hero h2{margin:0 0 4px;font-size:22px;letter-spacing:-.02em}.mw-qa{display:flex;gap:8px;flex-wrap:wrap}
.mw-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:1000px){.mw-grid{grid-template-columns:1fr}}
.mw-c{display:flex;flex-direction:column;gap:4px;min-width:0}.mw-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}.mw-h h3{margin:0;font-size:15px}
.mw-row{display:flex;gap:10px;align-items:center;padding:9px 8px;border-radius:10px;cursor:pointer}.mw-row:hover{background:var(--hover)}
.mw-t{flex:1;min-width:0;display:flex;flex-direction:column}.mw-t b{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mw-t span{font-size:12.5px;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mw-t i{font-style:normal;font-weight:600}
.mw-key{font:800 10.5px ui-monospace,Menlo,monospace;color:#fff;border-radius:7px;padding:5px 6px;min-width:38px;text-align:center;flex:none}
.mw-n{width:24px;height:24px;border-radius:50%;background:var(--acc-bg);color:var(--acc2);display:grid;place-items:center;font-weight:800;font-size:12px;flex:none}
.mw-empty{color:var(--mute);font-size:13.5px;padding:10px;background:var(--card2);border-radius:10px}
.mw-projs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}.mw-p{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-left:4px solid var(--pc);border-radius:11px;padding:9px 10px;cursor:pointer}.mw-p:hover{background:var(--hover)}
.mw-todo-add{display:flex;gap:6px;margin-bottom:6px}.mw-todo-add input[type=text]{flex:1;min-width:0}.mw-todo-add input[type=date]{width:140px}
.mw-td{display:flex;gap:8px;align-items:center;padding:5px 2px;border-bottom:1px solid var(--line);font-size:14px}.mw-td span{flex:1}.mw-td em{font-style:normal;font-size:11.5px;color:var(--dim);background:var(--card2);border-radius:6px;padding:1px 7px}
.mw-td.late em{color:#fff;background:var(--bad)}.mw-td.done span{text-decoration:line-through;color:var(--dim)}.mw-td .iconbtn{width:26px;height:26px;opacity:.5}.mw-td:hover .iconbtn{opacity:1}
#mw-notes{width:100%;min-height:120px;margin-top:8px;resize:vertical;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--card2);font:13.5px/1.5 inherit}`;
  document.head.append(st);
  window.__dash = { digestCard, teamCard };

  // ================= My workspace (team members): where to continue, what is next, own projects, notes & plan =================
  async function myWorkspace() {
    const wrap = el('div', { class: 'mw' }); const SST = { todo: ['Todo', '#8e8b82'], progress: ['In progress', '#2f6fde'], review: ['In review', '#b7791f'], done: ['Done', '#1f9d6b'] };
    let sess = [], meta = {}, reqs = [], notes = { notes: '', todos: [] };
    try { [sess, meta, reqs, notes] = await Promise.all([api('/api/sessions').catch(() => []), api('/api/session-meta?on=' + encodeURIComponent(SRV)).catch(() => ({})), api('/api/requests').then(r => r.items || []).catch(() => []), api('/api/my-notes').catch(() => ({ notes: '', todos: [] })), loadProjects()]); } catch {}
    SMETA[SRV] = meta; const P = projOn(SRV), today = new Date().toISOString().slice(0, 10), h = new Date().getHours();
    const st = s => SST[(meta[s.id] || {}).status], pOf = s => P.filter(p => underF(s.cwd, p.folder)).sort((a, b) => b.folder.length - a.folder.length)[0];
    const recent = sess.filter(s => (meta[s.id] || {}).status !== 'done').slice(0, 4);
    const next = [...sess.filter(s => ['todo', 'progress', 'review'].includes((meta[s.id] || {}).status)).slice(0, 6).map(s => ({ k: 's', s, t: s.title, sub: SST[meta[s.id].status][0], c: SST[meta[s.id].status][1] })),
      ...reqs.filter(r => r.by === ME.username && !['done', 'wontdo'].includes(r.status)).slice(0, 4).map(r => ({ k: 'r', r, t: r.title, sub: 'Request · ' + String(r.status).replace('needinfo', 'needs your answer'), c: r.status === 'needinfo' ? '#b7791f' : '#8e8b82' })),
      ...(notes.todos || []).filter(t => !t.done && t.due && t.due <= today).map(t => ({ k: 't', t: t.text, sub: t.due < today ? 'overdue · ' + t.due : 'due today', c: t.due < today ? '#c2413a' : '#2f6fde' }))];
    const card = (title, sub, body, cls = '') => `<section class="card mw-c ${cls}"><div class="mw-h"><h3>${title}</h3>${sub ? `<span class="small mute">${sub}</span>` : ''}</div>${body}</section>`;
    wrap.innerHTML = `<div class="mw-hero"><div><h2>${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${esc(ME.username)} 👋</h2><div class="mute">${next.length ? `You have <b>${next.length}</b> thing${next.length > 1 ? 's' : ''} lined up — start with the first one below.` : 'Nothing pending — a good time to start something new.'}</div></div>
      <div class="mw-qa"><button class="btn pri" data-go="new">${ic('plus', 'sm')}New session</button>${recent[0] ? `<button class="btn" data-open="${recent[0].id}">${ic('chat', 'sm')}Continue last</button>` : ''}<button class="btn" data-go="req">${ic('bulb', 'sm')}Ask for something</button></div></div>
      <div class="mw-grid">
      ${card('▶ Continue where you left off', 'your latest sessions', recent.length ? recent.map(s => { const p = pOf(s), x = st(s); return `<div class="mw-row" data-open="${s.id}">${p ? `<span class="mw-key" style="background:${esc(p.color)}">${esc(p.key)}</span>` : '<span class="mw-key" style="background:var(--line2)">—</span>'}<div class="mw-t"><b>${esc(s.title)}</b><span>${x ? `<i style="color:${x[1]}">● ${x[0]}</i> · ` : ''}${esc(String(s.lastReply || '').slice(0, 90))}</span></div><span class="small dim">${ago(s.mtime)}</span></div>` }).join('') : '<div class="mw-empty">No sessions yet — press <b>New session</b> and tell Claude what to build.</div>')}
      ${card('🎯 Next up', 'from your sessions, requests and plan', next.length ? next.map((n, i) => `<div class="mw-row" ${n.k === 's' ? `data-open="${n.s.id}"` : n.k === 'r' ? 'data-go="req"' : ''}><span class="mw-n">${i + 1}</span><div class="mw-t"><b>${esc(n.t)}</b><span style="color:${n.c}">${esc(n.sub)}</span></div></div>`).join('') : '<div class="mw-empty">Mark a session <b>Todo</b> or <b>In progress</b> (⋯ menu in Code), or add a to-do with a date — it shows up here.</div>')}
      ${card('🗂 My projects', P.length ? P.length + ' on ' + esc(SRV) : '', P.length ? `<div class="mw-projs">${P.map(p => { const S = sess.filter(s => underF(s.cwd, p.folder)), prog = S.filter(s => (meta[s.id] || {}).status === 'progress').length;
          return `<div class="mw-p" data-proj="${esc(p.id)}" style="--pc:${esc(p.color)}"><span class="mw-key" style="background:${esc(p.color)}">${esc(p.key)}</span><div class="mw-t"><b>${esc(p.name)}</b><span>${S.length} sessions${prog ? ` · ${prog} in progress` : ''}${p.myRole === 'lead' ? ' · lead' : ''}</span></div></div>` }).join('')}</div>` : '<div class="mw-empty">You are not in a project on this server yet.</div>')}
      ${card('📝 My notes & plan', '<span id="mw-saved">saved automatically</span>', `<div class="mw-todo-add"><input type="text" id="mw-tt" placeholder="Next thing to build or fix…"><input type="date" id="mw-td" title="When"><button class="btn sm" id="mw-ta">Add</button></div><div id="mw-todos"></div>
          <textarea id="mw-notes" placeholder="Your notes — ideas, commands, links, what to tell Claude tomorrow…">${esc(notes.notes || '')}</textarea>`, 'mw-notes')}
      </div>`;
    // wiring
    wrap.querySelectorAll('[data-open]').forEach(x => x.onclick = () => go('code', x.dataset.open));
    wrap.querySelectorAll('[data-go]').forEach(x => x.onclick = () => x.dataset.go === 'new' ? go('code', 'new') : go('requests'));
    wrap.querySelectorAll('[data-proj]').forEach(x => x.onclick = () => { localStorage.setItem('devhub-proj-' + SRV, x.dataset.proj); go('code'); });
    let todos = (notes.todos || []).slice(), saveT = null;
    const save = () => { clearTimeout(saveT); wrap.querySelector('#mw-saved').textContent = 'saving…'; saveT = setTimeout(async () => { try { await post('/api/my-notes', { notes: wrap.querySelector('#mw-notes').value, todos }); wrap.querySelector('#mw-saved').textContent = 'saved ✓'; } catch (e) { wrap.querySelector('#mw-saved').textContent = 'not saved — ' + e.message; } }, 700); };
    const drawTodos = () => { const L = todos.slice().sort((a, b) => (a.done - b.done) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
      wrap.querySelector('#mw-todos').innerHTML = L.length ? L.map(t => `<div class="mw-td ${t.done ? 'done' : ''} ${!t.done && t.due && t.due < today ? 'late' : ''}"><input type="checkbox" data-tk="${esc(t.id)}" ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span>${t.due ? `<em>${t.due === today ? 'today' : esc(t.due)}</em>` : ''}<button class="iconbtn" data-tx="${esc(t.id)}" title="Remove">${ic('x', 'sm')}</button></div>`).join('') : '<div class="small dim" style="padding:4px 0 8px">No plans yet — add what you will build next.</div>';
      wrap.querySelectorAll('[data-tk]').forEach(c => c.onchange = () => { const t = todos.find(x => x.id === c.dataset.tk); t.done = c.checked; drawTodos(); save(); });
      wrap.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => { todos = todos.filter(x => x.id !== b.dataset.tx); drawTodos(); save(); }); };
    const add = () => { const tx = wrap.querySelector('#mw-tt'), v = tx.value.trim(); if (!v) return; todos.push({ id: Math.random().toString(36).slice(2, 8), text: v, due: wrap.querySelector('#mw-td').value || null, done: false, at: Date.now() }); tx.value = ''; drawTodos(); save(); };
    wrap.querySelector('#mw-ta').onclick = add; wrap.querySelector('#mw-tt').onkeydown = e => { if (e.key === 'Enter') add(); };
    wrap.querySelector('#mw-notes').oninput = save; drawTodos();
    return wrap;
  }

  let days = +(localStorage.getItem('devhub-days') || 30), refreshTimer = null, lastData = null;

  const openFolds = new Set();
  // ================= Running now, per server (admin): what is working and roughly when it finishes =================
  const dur = ms => { const m = Math.max(1, Math.round(ms / 60e3)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); };
  const atClock = ms => new Date(Date.now() + ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  const baseName = p => String(p || '').replace(/\/+$/, '').split('/').pop() || '/';
  function runRowEl(r, x) {
    const row = el('div', { class: 'rn-r ' + x.state + (x.basis === 'late' ? ' late' : '') });
    const meta = [x.owner || (x.kind === 'terminal' ? 'terminal' : null), x.cwd ? baseName(x.cwd) : null].filter(Boolean).join(' · ');
    const step = x.todo && x.todo.total ? `Step ${Math.min(x.todo.done + 1, x.todo.total)} of ${x.todo.total}${x.todo.now ? ': ' + x.todo.now : ''}` : null;
    let right, sub = null, frac = null;
    if (x.state === 'approval') right = el('span', { class: 'rn-pill warn', text: 'Needs approval' });
    else if (x.state === 'idle') right = el('span', { class: 'rn-pill', text: 'Idle' });
    else if (x.state === 'waiting') { right = el('b', { text: '~' + dur(x.eta) + ' left' }); sub = 'limit wait · resumes ' + atClock(x.waitingUntil - Date.now()); }
    else if (x.eta == null) { right = el('span', { class: 'rn-pill warn', text: 'Longer than usual' }); sub = 'running ' + dur(x.elapsed || 0); }
    else { right = el('b', { text: '~' + dur(x.eta) + ' left' }); sub = 'by ' + atClock(x.eta); frac = x.todo && x.basis === 'steps' ? x.todo.done / x.todo.total : (x.elapsed || 0) / ((x.elapsed || 0) + x.eta); }
    row.append(
      el('div', { class: 'rn-l' }, [el('div', { class: 'rn-t', text: x.title, title: x.title }),
        el('div', { class: 'rn-m', text: [meta, x.state === 'idle' ? null : x.elapsed != null ? 'working ' + dur(x.elapsed) : null, x.queued ? `+${x.queued} queued` : null].filter(Boolean).join(' · ') }),
        step ? el('div', { class: 'rn-step', text: step, title: step }) : null]),
      el('div', { class: 'rn-e' }, [right, sub ? el('span', { class: 'rn-s', text: sub }) : null]));
    if (x.state === 'working' || x.state === 'waiting') row.append(el('div', { class: 'rn-bar' + (frac == null ? ' ind' : '') }, el('i', { style: frac == null ? '' : `width:${Math.round(Math.min(.97, Math.max(.04, frac)) * 100)}%` })));
    if (x.sessionId) { row.classList.add('click'); row.tabIndex = 0; row.title = 'Open this session';
      const open = () => { if (r.server !== SRV && typeof setSrv === 'function') setSrv(r.server); go('code', x.sessionId); };
      row.onclick = open; row.onkeydown = e => { if (e.key === 'Enter') open(); }; }
    return row;
  }
  function runningNow(fr) {
    const wrap = el('div', { class: 'rn-grid' });
    if (!fr || !fr.servers) { wrap.append(el('div', { class: 'card vz-card small mute', text: 'Could not load what is running right now.' })); return wrap; }
    const list = fr.servers.slice().sort((a, b) => (b.working + b.waitingApproval) - (a.working + a.waitingApproval) || a.server.localeCompare(b.server));
    for (const r of list) {
      const c = el('section', { class: 'card rn-c' + (!r.ok ? ' off' : r.working ? ' busy' : '') });
      const counts = !r.ok ? 'Not reachable' : [`${r.working} working`, r.waitingApproval ? `${r.waitingApproval} need approval` : null, r.idle ? `${r.idle} idle` : null].filter(Boolean).join(' · ');
      c.append(el('div', { class: 'rn-h' }, [el('i', { class: 'rn-dot' }), el('b', { class: 'rn-n', text: r.server }), el('span', { class: 'rn-cnt', text: counts })]));
      let big, small;
      if (!r.ok) { big = 'Server not reachable'; small = r.error || ''; }
      else if (!r.working && !r.waitingApproval) { big = 'Nothing running'; small = r.idle ? 'Open windows are idle' : 'Free for new work'; }
      else if (!r.working) { big = 'Waiting for you'; small = 'Approve to let it continue'; }
      else if (r.allDoneIn == null) { big = 'Finish time unclear'; small = 'One run is taking longer than usual'; }
      else { big = 'All done in ~' + dur(r.allDoneIn); small = 'around ' + atClock(r.allDoneIn); }
      c.append(el('div', { class: 'rn-done' }, [el('div', { class: 'rn-big', text: big }), small ? el('div', { class: 'rn-sm', text: small }) : null]));
      const act = r.runs.filter(x => x.state !== 'idle'), idle = r.runs.filter(x => x.state === 'idle');
      if (act.length) { const b = el('div', { class: 'rn-list' }); for (const x of act) b.append(runRowEl(r, x)); c.append(b); }
      if (idle.length) { const d = el('details', { class: 'rn-idle' }, [el('summary', { text: `${idle.length} idle window${idle.length > 1 ? 's' : ''}` })]);
        const b = el('div', { class: 'rn-list' }); for (const x of idle) b.append(runRowEl(r, x)); d.append(b); c.append(d); }
      if (r.ok) c.append(el('div', { class: 'rn-foot', text: r.samples ? `Estimates: a run here usually takes ~${dur(r.typical)} (last 14 days)${r.old ? ' · update this server for step-by-step progress' : ''}` : 'Estimates get better after a few finished runs' }));
      wrap.append(c);
    }
    return wrap;
  }

  window.renderDashboard = async function () {
    clearInterval(refreshTimer);
    if (!lastData || lastData.server !== SRV) main.innerHTML = '<div class="empty">Building dashboard… (first load reads every transcript)</div>';
    else main.querySelector('.vz-root')?.classList.add('vz-loading');
    let d, fleet = null, tu = null, fr = null;
    try {
      [d, fleet, tu, fr] = await Promise.all([api('/api/dashboard?days=' + days), isAdm() && ME.servers.length > 1 ? api('/api/servers').catch(() => null) : null, isAdm() ? api('/api/team-usage?days=' + days).catch(() => null) : null, isAdm() ? api('/api/fleet-running').catch(() => null) : null]);
    } catch (e) { main.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    lastData = d;
    if (view !== 'overview') return;
    const root = el('div', { class: 'vz-root' });

    // header + filters (one row, scope everything below)
    const ranges = el('div', { class: 'vz-seg', role: 'group', 'aria-label': 'Time range' }, [7, 30, 90].map(n => {
      const b = el('button', { class: n === days ? 'on' : '', text: `Last ${n} days` }); b.onclick = () => { days = n; localStorage.setItem('devhub-days', n); window.renderDashboard(); }; return b; }));
    const upd = el('span', { class: 'vz-upd', text: 'Updated just now · auto-refresh 30 s' });
    const hr = new Date(Date.now() + 5.5 * 3600e3).getUTCHours(), greet = hr < 5 ? 'Working late' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const hero = el('section', { class: 'vz-hero' }, [el('div', { class: 'vz-hero-top' }, [
      el('div', { class: 'vz-hero-t' }, [el('div', { class: 'vz-eyebrow', text: isAdm() ? 'Admin dashboard' : 'My dashboard' }), el('h1', { text: `${greet}, ${ME.username}` }),
        el('p', { class: 'vz-hero-sub' }, [el('span', { class: 'vz-srv' }, [el('i', { class: 'vz-dot' }), el('span', { text: d.server })]), el('span', { text: `${d.health ? d.health.host + ' · ' : ''}${d.now.sessionsTotal} sessions${isAdm() ? '' : ' in your folders'} · ${d.now.live} live now` })])]),
      el('div', { class: 'vz-filters' }, [ranges, upd])])]);
    root.append(hero);
    const sec = (t, sub) => el('div', { class: 'vz-sec' }, [el('span', { text: t }), sub ? el('small', { text: sub }) : null]);
    if (isAdm()) { const q = el('div', { class: 'vz-quick' }); for (const [lab, v, i] of [['New session', 'code', 'plus'], ['Requests', 'requests', 'bulb'], ['Apps & sites', 'apps', 'globe'], ['Servers', 'servers', 'server'], ['Sign-ins', 'logins', 'signin'], ['Activity log', 'audit', 'log']]) if (V[v]) { const b = el('button', { class: 'btn' + (v === 'code' ? ' pri' : '') }); b.innerHTML = (typeof ic === 'function' ? ic(i) : '') + `<span>${esc(lab)}</span>`; b.onclick = () => (v === 'code' && typeof openNewPicker === 'function' ? openNewPicker() : go(v, v === 'code' ? 'new' : undefined)); q.append(b); } hero.append(q); }

    // alerts
    if (d.alerts && d.alerts.length) {
      const order = { critical: 0, serious: 1, warning: 2, info: 3 };
      const box = el('div', { class: 'vz-alerts' });
      for (const a of d.alerts.sort((x, y) => order[x.level] - order[y.level])) {
        const [ic, lab] = STATUS[a.level] || STATUS.info;
        const row = el('div', { class: 'vz-alert ' + a.level }, [el('span', { class: 'vz-alert-i', text: ic, 'aria-hidden': 'true' }), el('b', { text: lab + ':' }), el('span', { text: ' ' + a.title }), a.detail ? el('span', { class: 'mute', text: ' — ' + a.detail }) : null]);
        if (a.view) { row.style.cursor = 'pointer'; row.onclick = () => go(a.view); }
        box.append(row);
      }
      if (fleet) for (const f of fleet.filter(x => !x.ok)) box.append(el('div', { class: 'vz-alert serious' }, [el('span', { class: 'vz-alert-i', text: '▲' }), el('b', { text: 'Serious:' }), el('span', { text: ` server ${f.name} is offline` }), el('span', { class: 'mute', text: ' — ' + (f.error || '') })]));
      root.append(box);
    }

    // KPI tiles first: the at-a-glance numbers
    const T = d.totals, sp = k => d.series.map(x => x[k]);
    const kpis = el('div', { class: 'vz-tiles' });
    kpis.append(
      tile('Active sessions', fmtN(T.cur.sessions), T.cur.sessions, T.prev.sessions, sp('sessions'), null, 'layers'),
      tile('Prompts', fmtN(T.cur.prompts), T.cur.prompts, T.prev.prompts, sp('prompts'), null, 'chat'),
      tile('Output tokens', fmtN(T.cur.out), T.cur.out, T.prev.out, sp('out'), null, 'sparkle'),
      tile('Tool calls', fmtN(T.cur.tools), T.cur.tools, T.prev.tools, sp('tools'), null, 'term'),
      tile('Live right now', String(d.now.live), null, null, null, `${d.now.busy} working · ${d.now.procs} processes · ${d.now.jobsRunning} portal jobs`, 'pulse'),
      tile('Tokens processed', fmtN(T.cur.tokens), T.cur.tokens, T.prev.tokens, sp('tokens'), null, 'zap'));
    if (isAdm()) { const nW = fr && fr.servers ? fr.servers.reduce((a, r) => a + (r.working || 0), 0) : 0, nS = fr && fr.servers ? fr.servers.length : 0;
      root.append(sec('Running now', nS ? `${nW} working on ${nS} server${nS > 1 ? 's' : ''} · live` : 'live'), runningNow(fr));
      let secNode = null; const drawSec = x => { if (x && x.servers) lastSec = x; const nn = secCenter(x, drawSec); if (secNode) secNode.replaceWith(nn); secNode = nn; };
      drawSec(lastSec || 'loading'); root.append(sec('Security & risk', 'read-only checks on every server'), secNode);
      api('/api/fleet-security').then(drawSec, () => drawSec(null)); }
    root.append(sec('At a glance', `${d.server} · last ${days} days`), kpis);

    if (!isAdm()) { root.append(sec('My workspace')); root.append(await myWorkspace()); }
    root.append(sec(isAdm() ? 'Today' : 'Your day'));
    root.append(await digestCard(tu && tu.members));
    if (tu) { root.append(sec('Team', 'all servers')); root.append(teamCard(tu)); }
    root.append(sec('Usage details', `${d.server} · last ${days} days`));

    // model colours follow the entity: fixed slot by overall rank in this response, Other = gray
    const topModels = d.models.slice(0, 4).map(m => m.name);
    const slot = ['--vz-1', '--vz-2', '--vz-3', '--vz-4'].map(css), other = css('--vz-other');
    const colorOf = name => { const i = topModels.indexOf(name); return i >= 0 ? slot[i] : other; };
    const keys = [...topModels, ...(d.models.length > 4 ? ['Other'] : [])], colors = keys.map(colorOf);
    const colSeries = d.series.map(x => { const v = {}; for (const [m, n] of Object.entries(x.models)) { const k = topModels.includes(m) ? m : 'Other'; v[k] = (v[k] || 0) + n; } return { date: x.date, v }; });
    root.append(studio(d, { series: colSeries, keys, colors }));
    const mi = d.models.slice(0, 4).map(m => ({ name: m.name, v: m.out })), mo = d.models.slice(4).reduce((a, m) => a + m.out, 0); if (mo) mi.push({ name: 'Other', v: mo });
    root.append(el('div', { class: 'vz-grid2 wide' }, [
      card('When work happens', 'prompts by weekday and hour (India time)', heatmap(d.heat)),
      card('Model mix', 'share of output tokens', d.models.length ? donut(mi, colorOf, fmtN, 'output tokens') : el('div', { class: 'empty', text: 'No activity in this period.' }))]));

    // tools + projects
    const projT = el('table', { class: 'vz-t' });
    const ptop = Math.max(1, ...d.projects.map(p => p.out));
    projT.append(el('thead', {}, el('tr', {}, ['Folder', 'Sessions', 'Prompts', 'Output tokens', ''].map((h, i) => el('th', { class: i && i < 4 ? 'num' : '', text: h })))));
    const pb = el('tbody'); for (const p of d.projects.slice(0, 10)) pb.append(el('tr', {}, [el('td', { class: 'st-fc' }, folderCell(p.folder)), el('td', { class: 'num', text: String(p.sessions) }), el('td', { class: 'num', text: String(p.prompts) }), el('td', { class: 'num', text: fmtN(p.out) }),
      el('td', { style: 'width:120px' }, el('div', { class: 'vz-thin' }, el('div', { style: `width:${Math.max(2, (p.out / ptop) * 100)}%` })))])); projT.append(pb);
    root.append(el('div', { class: 'vz-grid2' }, [card('Tools Claude used', 'calls in period', hbars(d.tools.map(x => ({ name: x.name, v: x.n })), { color: css('--vz-1'), fmt: v => fmtN(v) })),
      card('Busiest folders', 'by output tokens', d.projects.length ? el('div', { class: 'vz-scroll' }, projT) : el('div', { class: 'empty', text: 'No activity in this period.' }))]));

    // top sessions
    const st = el('table', { class: 'vz-t' });
    st.append(el('thead', {}, el('tr', {}, ['Session', 'Status', 'Prompts', 'Tool calls', 'Output tokens', 'Last active'].map((h, i) => el('th', { class: i > 1 && i < 5 ? 'num' : '', text: h })))));
    const sb = el('tbody'); for (const x of d.topSessions) { const tr = el('tr', { class: 'click' }, [el('td', {}, [el('div', { class: 'title', text: x.title }), el('div', { class: 'mono small mute', text: x.cwd || '' })]), el('td', {}, x.live ? el('span', { class: 'pill ' + (/busy|running|working/.test(x.live) ? 'busy' : 'live'), text: '● ' + x.live }) : el('span', { class: 'pill', text: 'idle' })),
      el('td', { class: 'num', text: String(x.prompts) }), el('td', { class: 'num', text: String(x.tools) }), el('td', { class: 'num', text: fmtN(x.out) }), el('td', { text: ago(x.last) })]); tr.onclick = () => go('session', x.id); sb.append(tr); } st.append(sb);
    root.append(card('Top sessions', 'by output tokens in period', d.topSessions.length ? el('div', { class: 'vz-scroll' }, st) : el('div', { class: 'empty', text: 'No activity in this period.' })));

    // live now
    const lp = el('table', { class: 'vz-t' });
    lp.append(el('thead', {}, el('tr', {}, ['PID', 'Session', 'Status', 'Uptime', 'RAM', 'CPU'].map((h, i) => el('th', { class: i > 2 ? 'num' : '', text: h })))));
    const lb = el('tbody'); for (const p of d.processes) { const tr = el('tr', { class: p.sessionId ? 'click' : '' }, [el('td', { class: 'mono nowrap', text: String(p.pid) }), el('td', {}, [el('div', { class: 'title', text: p.title || (p.portalJob ? `Portal job #${p.portalJob.id} (${p.portalJob.owner})` : 'claude ' + (p.entrypoint || '')) }), el('div', { class: 'mono small mute', text: p.cwd || '' })]),
      el('td', {}, el('span', { class: 'pill ' + (/busy|running|working/.test(p.status) ? 'busy' : 'live'), text: '● ' + p.status })), el('td', { class: 'num', text: dur(p.elapsed) }), el('td', { class: 'num', text: p.rssMB + ' MB' }), el('td', { class: 'num', text: p.cpu + '%' })]); if (p.sessionId) tr.onclick = () => go('session', p.sessionId); lb.append(tr); } lp.append(lb);
    const liveCard = card('Live now', `${d.processes.length} Claude processes`, d.processes.length ? el('div', { class: 'vz-scroll' }, lp) : el('div', { class: 'empty', text: 'Nothing running.' }));
    if (d.jobs.some(j => j.running)) liveCard.append(el('div', { class: 'small', style: 'margin-top:8px' }, [el('b', { text: 'Running portal jobs: ' }), ...d.jobs.filter(j => j.running).map(j => el('span', { class: 'pill busy', style: 'margin-right:6px', text: `#${j.id} ${j.owner} · ${ago(j.startedAt)}` }))]));

    root.append(sec(isAdm() ? 'Servers & health' : 'Running now'));
    if (isAdm()) {
      const h = d.health;
      const healthCard = card('Server health', `${h.host} · up ${dur(h.uptime)} · ${h.cpus} cores`, [
        meter('CPU load (5 min)', h.load[1] / h.cpus, `${h.load[1].toFixed(2)} / ${h.cpus}`),
        meter('Memory', 1 - h.mem.free / h.mem.total, `${fmtB(h.mem.total - h.mem.free)} of ${fmtB(h.mem.total)}`),
        h.disk ? meter('Disk (home)', 1 - h.disk.free / h.disk.total, `${fmtB(h.disk.total - h.disk.free)} of ${fmtB(h.disk.total)}`) : null,
        el('div', { class: 'small mute', style: 'margin-top:6px', text: `Transcripts use ${fmtB(h.transcripts)} · Node ${h.node}` })]);
      root.append(el('div', { class: 'vz-grid2' }, [liveCard, healthCard]));

      if (fleet) {
        const fl = el('div', { class: 'vz-fleet' });
        for (const f of fleet) { const c = el('div', { class: 'vz-fleet-c' + (f.name === SRV ? ' on' : '') }, [el('div', {}, [el('b', { text: f.name }), f.local ? el('span', { class: 'pill', style: 'margin-left:6px', text: 'hub' }) : null]),
          el('div', { class: 'small' }, f.ok ? el('span', { class: 'pill live', text: '● online' }) : el('span', { class: 'pill err', text: '✕ offline' })),
          el('div', { class: 'small mute', text: f.ok ? `${f.sessions} sessions · ${f.live} live · ${f.procs} processes` : (f.error || '') })]);
          c.onclick = () => { setSrv(f.name); window.renderDashboard(); }; fl.append(c); }
        root.append(card('Servers', 'click one to switch the dashboard', fl));
      }

      root.append(sec('People & activity'));
      const dt = el('table', { class: 'vz-t' });
      dt.append(el('thead', {}, el('tr', {}, ['Developer', 'Folders', 'Modes', 'Last sign-in', 'Actions (7 d)', 'Runs (7 d)', 'Failed sign-ins (7 d)'].map((x, i) => el('th', { class: i > 3 ? 'num' : '', text: x })))));
      const db = el('tbody'); for (const x of d.developers) { const tr = el('tr', { class: 'click' }, [el('td', {}, [el('b', { text: x.username }), x.disabled ? el('span', { class: 'pill err', style: 'margin-left:6px', text: 'disabled' }) : null]),
        el('td', { class: 'mono small', text: x.projects.length ? x.projects.join(', ') : '— none —' }), el('td', { class: 'small', text: x.modes.join(', ') }), el('td', { text: x.lastLogin ? ago(x.lastLogin) : 'never' }),
        el('td', { class: 'num', text: String(x.actions7d) }), el('td', { class: 'num', text: String(x.runs7d) }), el('td', { class: 'num', text: String(x.failed7d) })]); tr.onclick = () => go('audit', x.username); db.append(tr); } dt.append(db);
      root.append(card('Developers', 'click a row for their activity', d.developers.length ? el('div', { class: 'vz-scroll' }, dt) : el('div', { class: 'empty', text: 'No developers yet.' })));

      const feed = el('div', { class: 'vz-feed' });
      for (const r of d.activity) { const { ts, user, action, ...rest } = r; const det = Object.entries(rest).filter(([k]) => k !== 'ip').map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ');
        feed.append(el('div', { class: 'vz-feed-r' }, [el('span', { class: 'small mute vz-feed-t', text: ago(ts) }), el('b', { text: user }), el('span', { class: 'pill' + (/fail|blocked/.test(action) ? ' err' : ''), text: action }), el('span', { class: 'small mute', text: det.slice(0, 140) })])); }
      root.append(card('Recent activity', null, [feed, el('a', { href: '#audit', class: 'small', text: 'Full activity log →' })]));
    } else root.append(liveCard);

    // phone: the long detail sections fold into tap-to-open groups so the page is short
    if (matchMedia('(max-width:900px)').matches) {
      const FOLD = { 'Usage details': 'charts, models, tools, folders, top sessions', 'Servers & health': 'live processes, CPU, memory, disk, servers', 'People & activity': 'developers and recent activity' };
      let cur = null;
      for (const n of [...root.children]) {
        if (n.classList.contains('vz-sec')) {
          const t = n.firstChild.textContent;
          if (FOLD[t]) {
            const d = el('details', { class: 'vz-fold' }); if (openFolds.has(t)) d.open = true;
            d.addEventListener('toggle', () => { d.open ? openFolds.add(t) : openFolds.delete(t); });
            root.insertBefore(d, n); const sm = el('summary'); sm.append(n, el('span', { class: 'vz-fold-h', text: FOLD[t] })); d.append(sm); cur = d; continue;
          }
          cur = null; continue;
        }
        if (cur) cur.append(n);
      }
    }
    for (const t of root.querySelectorAll('table.vz-t')) { const hs = [...t.querySelectorAll('thead th')].map(h => h.textContent.trim()); if (hs.length) for (const tr of t.querySelectorAll('tbody tr')) [...tr.children].forEach((td, i) => td.setAttribute('data-label', hs[i] || '')); }
    main.replaceChildren(root);
    const t0 = Date.now();
    refreshTimer = setInterval(() => {
      if (view !== 'overview') return clearInterval(refreshTimer);
      const s = Math.round((Date.now() - t0) / 1000); upd.textContent = `Updated ${s < 5 ? 'just now' : s + ' s ago'} · auto-refresh 30 s`;
      if (s >= 30 && !document.hidden && !document.querySelector('.vz-root details.vz-table[open]') && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.mw'))) window.renderDashboard();
    }, 5000);
  };
})();
