// TT DevHub — Team → Access control (admin). Loaded after index.html's main script; uses its helpers:
// $, main, esc, ic, api, post, toast, openDrawer, closeDrawer, userDrawer, agoS, ME, V, PERM_INFO, MODE_OPTS, MODEL_OPTS, PRESETS.
// Tabs: Access matrix (members × servers × projects, inline + bulk changes), Roles, Members (the classic list).
(() => {
  if (typeof V === 'undefined' || !V.users) return;
  const membersList = V.users; // the classic member table from index.html
  const st = document.createElement('style');
  st.textContent = `
.ax-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin:-4px 0 16px;overflow-x:auto}
.ax-tabs button{all:unset;cursor:pointer;padding:9px 14px;font-size:13.5px;color:var(--mute);border-bottom:2px solid transparent;display:inline-flex;gap:7px;align-items:center;white-space:nowrap}
.ax-tabs button.on{color:var(--ink);border-color:var(--acc);font-weight:600}.ax-tabs .n{font-size:11px;background:var(--card2);border:1px solid var(--line);border-radius:99px;padding:0 7px;color:var(--mute);font-weight:500}
.ax-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.ax-kpi{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px}.ax-kpi b{display:block;font-size:22px;line-height:1.2}.ax-kpi span{font-size:12px;color:var(--mute)}
.ax-kpi.warn{border-color:#e9c46a;background:#fffaf0}.ax-kpi.warn b{color:#a66a00}
.ax-wrap{overflow:auto;max-height:calc(100vh - 290px);border:1px solid var(--line);border-radius:12px;background:var(--card)}
.ax-t{border-collapse:separate;border-spacing:0;font-size:13px;min-width:100%}
.ax-t th,.ax-t td{padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap;text-align:center;vertical-align:middle}
.ax-t thead th{position:sticky;top:0;background:var(--card2);z-index:2;font-weight:600;font-size:12px;color:var(--mute)}
.ax-t thead tr.g th{top:0;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--dim);border-bottom:0;padding-bottom:2px}
.ax-t thead tr.h th{top:24px}
.ax-t .stick{position:sticky;left:0;background:var(--card);z-index:1;text-align:left;border-right:1px solid var(--line)}
.ax-t thead .stick{z-index:3;background:var(--card2)}
.ax-t tbody tr:hover td{background:#fbf8f2}.ax-t tbody tr:hover .stick{background:#fbf8f2}.ax-t tr.sel td,.ax-t tr.sel .stick{background:var(--acc-bg)}
.ax-t tr.off td{opacity:.55}
.ax-t .sep{border-left:2px solid var(--line2)}
.ax-who{display:flex;align-items:center;gap:9px;cursor:pointer}.ax-who .avatar{width:28px;height:28px;font-size:12px;flex:none}
.ax-who b{font-weight:600}.ax-who small{display:block;color:var(--dim);font-size:11.5px}
.ax-role{max-width:150px;padding:4px 8px;font-size:12.5px}
.ax-c{all:unset;cursor:pointer;min-width:46px;padding:4px 8px;border-radius:8px;display:inline-flex;gap:5px;align-items:center;justify-content:center;font-size:12px;color:var(--dim);border:1px dashed transparent}
.ax-c:hover{border-color:var(--line2);background:var(--card)}
.ax-c.has{color:var(--ink);background:#eef6f1;border:1px solid #cfe7d9}.ax-c.has.wide{background:#fdf0ea;border-color:#f1cdbd}
.ax-c .d{width:7px;height:7px;border-radius:50%;display:inline-block}
.ax-p{all:unset;cursor:pointer;width:28px;height:28px;border-radius:8px;display:inline-grid;place-items:center;border:1px solid var(--line);color:var(--dim);font-size:13px;background:var(--card)}
.ax-p:hover{border-color:var(--acc)}.ax-p.m{background:#eef6f1;border-color:#9fd2b4;color:#1f7a4d}.ax-p.l{background:#fdf0ea;border-color:#e8a688;color:#b5583a}
.ax-ph{display:inline-flex;flex-direction:column;align-items:center;gap:2px;max-width:110px}.ax-ph i{width:22px;height:4px;border-radius:3px;display:block}
.ax-ph span{overflow:hidden;text-overflow:ellipsis;max-width:110px}.ax-ph small{font-weight:400;color:var(--dim);font-size:10.5px}
.ax-src{display:inline-block;font-size:10.5px;padding:1px 7px;border-radius:99px;border:1px solid var(--line);color:var(--mute);background:var(--card2)}
.ax-src.direct{color:#2f6fde;border-color:#c5d6f6;background:#f2f6fe}.ax-src.role{color:#7d3fa0;border-color:#e0cbeb;background:#f8f2fb}.ax-src.project{color:#1f7a4d;border-color:#c9e6d6;background:#f0f8f3}
.ax-bulk{position:sticky;bottom:12px;margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--ink);color:#fff;border-radius:12px;padding:10px 12px;box-shadow:0 10px 30px rgba(0,0,0,.2);z-index:5}
.ax-bulk .sel{background:#2d2c2a;color:#fff;border-color:#4a4843}.ax-bulk .btn{background:#2d2c2a;color:#fff;border-color:#4a4843}.ax-bulk .btn.pri{background:var(--acc);border-color:var(--acc)}
.ax-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin:10px 2px 0}
.ax-legend span{display:inline-flex;gap:6px;align-items:center}
.ax-roles{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}
.ax-rc{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;cursor:pointer;display:flex;flex-direction:column;gap:10px;transition:border-color .15s,box-shadow .15s}
.ax-rc:hover{border-color:var(--line2);box-shadow:0 6px 20px rgba(0,0,0,.05)}
.ax-rc h3{margin:0;font-size:15px;display:flex;align-items:center;gap:8px}.ax-rc h3 i{width:10px;height:10px;border-radius:50%;display:inline-block}
.ax-rc p{margin:0;color:var(--mute);font-size:12.5px;min-height:17px}
.ax-chips{display:flex;flex-wrap:wrap;gap:5px}.ax-chips .pill{font-size:11px}
.ax-av{display:flex;align-items:center}.ax-av .avatar{width:24px;height:24px;font-size:11px;margin-left:-6px;border:2px solid var(--card)}.ax-av .avatar:first-child{margin-left:0}
.ax-new{border-style:dashed;align-items:center;justify-content:center;color:var(--mute);min-height:150px}
.ax-gl{list-style:none;margin:0;padding:0}.ax-gl li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.ax-gl li:last-child{border:0}
.ax-gl .mono{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ax-x{all:unset;cursor:pointer;color:var(--dim);padding:2px 6px;border-radius:6px}.ax-x:hover{background:#fdecea;color:#c0392b}
.ax-cols{display:flex;gap:6px}.ax-cols input[type=color]{width:34px;height:30px;padding:0;border:1px solid var(--line);border-radius:8px;background:none}
@media(max-width:900px){.ax-wrap{max-height:none}.ax-role{max-width:120px}.ax-bulk{bottom:86px}}
@media(max-width:600px){.ax-kpis{grid-template-columns:repeat(3,1fr);gap:6px}.ax-kpi{padding:8px 10px}.ax-kpi b{font-size:17px}.ax-kpi span{font-size:10.5px;line-height:1.3;display:block}.ax-t th,.ax-t td{padding:6px 7px}.ax-who small{display:none}}
`;
  document.head.append(st);

  let TAB = 'access', A = null, SEL = new Set(), F = { q: '', role: '', server: '', status: 'active' };
  const short = f => String(f).replace(/^\/home\/[^/]+/, '~');
  const wide = f => { const x = String(f); return x === '/' || /^\/home\/?[^/]*$/.test(x) || x === '/root' || x === '/home'; };
  const roleById = id => (A && A.roles.find(r => r.id === id)) || null;
  const projById = id => A.projects.find(p => p.id === id);
  const bulk = async (op, value, users, extra = {}) => { await post('/api/access/bulk', { op, value, users, ...extra }); };
  const PERM_ALL = [...PERM_INFO, ...(PERM_INFO.some(p => p[0] === 'files') ? [] : [['files', 'Edit files', 'Open, edit and save files in the file browser']])];

  async function load() { A = await api('/api/access'); for (const n of [...SEL]) if (!A.users.some(u => u.username === n)) SEL.delete(n); }

  function shell(body) {
    const t = (k, label, icon, n) => `<button data-t="${k}" class="${TAB === k ? 'on' : ''}">${ic(icon, 'sm')}${label}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;
    return `<div class="page"><div class="ax-tabs">${t('access', 'Access matrix', 'shield', null)}${t('roles', 'Roles', 'key', A ? A.roles.length : null)}${t('members', 'Members', 'users', A ? A.users.length : null)}</div><div id="ax-body">${body || ''}</div></div>`;
  }
  const bindTabs = () => main.querySelectorAll('.ax-tabs button').forEach(b => b.onclick = () => { TAB = b.dataset.t; V.users(); });

  V.users = async () => {
    try { await load(); } catch (e) { main.innerHTML = shell(`<div class="empty">${esc(e.message)}</div>`); bindTabs(); return; }
    if (TAB === 'members') {
      await membersList();
      const pg = main.querySelector('.page'); if (pg) { pg.insertAdjacentHTML('afterbegin', shell('').replace(/^<div class="page">|<div id="ax-body"><\/div><\/div>$/g, '')); }
      bindTabs(); return;
    }
    main.innerHTML = shell(''); bindTabs();
    (TAB === 'roles' ? renderRoles : renderMatrix)($('#ax-body'));
  };

  // ---------------- Access matrix ----------------
  function cellGrants(u, server) { return u.grants.filter(g => g.server === server); }
  function renderMatrix(box) {
    const srvs = A.servers.filter(s => !F.server || s.name === F.server);
    const projs = A.projects.filter(p => !F.server || p.server === F.server);
    const q = F.q.toLowerCase();
    const rows = A.users.filter(u => (F.status === 'all' || (F.status === 'active' ? !u.disabled : u.disabled))
      && (!q || u.username.includes(q) || (u.note || '').toLowerCase().includes(q))
      && (!F.role || (F.role === '_custom' ? !u.accessRole : u.accessRole === F.role)));
    const noAccess = A.users.filter(u => !u.disabled && !u.grants.length).length;
    const broad = A.users.filter(u => !u.disabled && u.grants.some(g => wide(g.folder))).length;
    const active = A.users.filter(u => !u.disabled).length;
    box.innerHTML = `
      <div class="ax-kpis">
        <div class="ax-kpi"><b>${active}</b><span>active members${A.users.length - active ? ` · ${A.users.length - active} disabled` : ''}</span></div>
        <div class="ax-kpi"><b>${A.roles.length}</b><span>roles · ${A.users.filter(u => !u.accessRole).length} custom members</span></div>
        <div class="ax-kpi"><b>${A.servers.length}</b><span>servers · ${A.projects.length} projects</span></div>
        <div class="ax-kpi ${noAccess ? 'warn' : ''}"><b>${noAccess}</b><span>members with no access</span></div>
        <div class="ax-kpi ${broad ? 'warn' : ''}"><b>${broad}</b><span>with a whole home folder</span></div>
      </div>
      <div class="toolbar">
        <input type="search" id="ax-q" placeholder="Search members…" value="${esc(F.q)}" style="flex:1;min-width:160px">
        <select class="sel" id="ax-fr"><option value="">All roles</option>${A.roles.map(r => `<option value="${esc(r.id)}" ${F.role === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}<option value="_custom" ${F.role === '_custom' ? 'selected' : ''}>Custom (no role)</option></select>
        <select class="sel" id="ax-fs"><option value="">All servers</option>${A.servers.map(s => `<option ${F.server === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
        <div class="seg" id="ax-st">${[['active', 'Active'], ['disabled', 'Disabled'], ['all', 'All']].map(([k, l]) => `<button data-s="${k}" class="${F.status === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <button class="btn pri" id="ax-add">${ic('plus', 'sm')}Add member</button>
      </div>
      ${rows.length ? `<div class="ax-wrap"><table class="ax-t">
        <thead><tr class="g"><th class="stick"></th><th></th>${srvs.length ? `<th class="sep" colspan="${srvs.length}">Servers · folders</th>` : ''}${projs.length ? `<th class="sep" colspan="${projs.length}">Projects</th>` : ''}</tr>
        <tr class="h"><th class="stick"><label style="display:inline-flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="ax-all" ${rows.every(u => SEL.has(u.username)) ? 'checked' : ''}>Member</label></th><th>Role</th>
        ${srvs.map((s, i) => `<th class="${i ? '' : 'sep'}" title="${s.online ? 'online' : 'offline'}"><span style="display:inline-flex;gap:6px;align-items:center"><i class="d" style="width:7px;height:7px;border-radius:50%;display:inline-block;background:${s.online ? '#1f9d6b' : '#c0392b'}"></i>${esc(s.name)}</span></th>`).join('')}
        ${projs.map((p, i) => `<th class="${i ? '' : 'sep'}"><span class="ax-ph" title="${esc(p.server + ':' + p.folder)}"><i style="background:${esc(p.color)}"></i><span>${esc(p.name)}</span><small>${esc(p.server)}</small></span></th>`).join('')}</tr></thead>
        <tbody>${rows.map(u => {
          const r = roleById(u.accessRole);
          return `<tr data-u="${esc(u.username)}" class="${SEL.has(u.username) ? 'sel' : ''} ${u.disabled ? 'off' : ''}">
          <td class="stick"><div style="display:flex;gap:10px;align-items:center"><input type="checkbox" class="ax-ck" ${SEL.has(u.username) ? 'checked' : ''}>
            <div class="ax-who" data-open><div class="avatar">${esc(u.username[0])}</div><div><b>${esc(u.username)}</b><small>${u.kind === 'marketing' ? 'Marketing' : 'Developer'}${u.disabled ? ' · disabled' : ''} · ${u.lastLogin ? agoS(u.lastLogin) : 'never signed in'}</small></div></div></div></td>
          <td><select class="sel ax-role" data-role>${`<option value="">Custom</option>` + A.roles.map(x => `<option value="${esc(x.id)}" ${u.accessRole === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>${r ? '' : ''}</td>
          ${srvs.map((s, i) => { const g = cellGrants(u, s.name), n = new Set(g.map(x => x.folder)).size, w = g.some(x => wide(x.folder));
            const dots = [...new Set(g.map(x => x.via))].map(v => `<i class="d" style="background:${v === 'direct' ? '#2f6fde' : v === 'role' ? '#9b59b6' : '#1f9d6b'}"></i>`).join('');
            return `<td class="${i ? '' : 'sep'}"><button class="ax-c ${n ? 'has' : ''} ${w ? 'wide' : ''}" data-srv="${esc(s.name)}" title="${esc(g.map(x => short(x.folder) + ' (' + x.via + ')').join('\n') || 'No access — click to add a folder')}">${n ? `${dots}${n} folder${n > 1 ? 's' : ''}` : '—'}</button></td>`; }).join('')}
          ${projs.map((p, i) => { const g = u.grants.find(x => x.via === 'project' && x.project === p.id);
            return `<td class="${i ? '' : 'sep'}"><button class="ax-p ${g ? (g.lead ? 'l' : 'm') : ''}" data-proj="${esc(p.id)}" title="${g ? (g.lead ? 'Lead' : 'Member') + ' — click to change' : 'Not in project — click to add'}">${g ? (g.lead ? '★' : '✓') : '+'}</button></td>`; }).join('')}
        </tr>`; }).join('')}</tbody></table></div>
        <div class="ax-legend"><span><i class="d" style="width:8px;height:8px;border-radius:50%;background:#2f6fde"></i>Direct folder</span><span><i class="d" style="width:8px;height:8px;border-radius:50%;background:#9b59b6"></i>From role</span><span><i class="d" style="width:8px;height:8px;border-radius:50%;background:#1f9d6b"></i>From project</span><span>✓ member · ★ lead (click to cycle)</span><span style="color:#b5583a">orange = whole home folder</span></div>`
      : `<div class="card empty">${ic('users')}<div>No members match these filters</div></div>`}
      ${SEL.size ? `<div class="ax-bulk"><b style="margin-right:4px">${SEL.size} selected</b>
        <select class="sel" id="bk-role"><option value="">Set role…</option>${A.roles.map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}<option value="_none">Custom (detach role)</option></select>
        <select class="sel" id="bk-proj"><option value="">Add to project…</option>${A.projects.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
        <select class="sel" id="bk-rproj"><option value="">Remove from project…</option>${A.projects.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
        <select class="sel" id="bk-srv"><option value="">Remove all access on…</option>${A.servers.map(s => `<option>${esc(s.name)}</option>`).join('')}</select>
        <button class="btn" id="bk-dis">Disable</button><button class="btn" id="bk-en">Enable</button><span style="flex:1"></span><button class="btn" id="bk-clr">Clear</button></div>` : ''}`;

    const rerender = () => renderMatrix(box);
    const refresh = async msg => { try { await load(); } catch (e) { toast(e.message); } if (msg) toast(msg); rerender(); };
    $('#ax-q').oninput = e => { F.q = e.target.value; const pos = e.target.selectionStart; rerender(); const n = $('#ax-q'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#ax-fr').onchange = e => { F.role = e.target.value; rerender(); };
    $('#ax-fs').onchange = e => { F.server = e.target.value; rerender(); };
    box.querySelectorAll('#ax-st button').forEach(b => b.onclick = () => { F.status = b.dataset.s; rerender(); });
    $('#ax-add').onclick = () => userDrawer(null);
    const all = $('#ax-all'); if (all) all.onchange = () => { rows.forEach(u => all.checked ? SEL.add(u.username) : SEL.delete(u.username)); rerender(); };
    box.querySelectorAll('tr[data-u]').forEach(tr => {
      const u = A.users.find(x => x.username === tr.dataset.u);
      tr.querySelector('.ax-ck').onchange = e => { e.target.checked ? SEL.add(u.username) : SEL.delete(u.username); rerender(); };
      tr.querySelector('[data-open]').onclick = () => userDrawer(u);
      tr.querySelector('[data-role]').onchange = async e => { const v = e.target.value; try { await bulk('role', v || '', [u.username]); refresh(v ? `${u.username} is now ${roleById(v).name}` : `${u.username} is now custom (keeps current permissions)`); } catch (er) { toast(er.message); rerender(); } };
      tr.querySelectorAll('[data-srv]').forEach(b => b.onclick = () => serverDrawer(u, b.dataset.srv, refresh));
      tr.querySelectorAll('[data-proj]').forEach(b => b.onclick = async () => {
        const p = projById(b.dataset.proj), g = u.grants.find(x => x.via === 'project' && x.project === p.id);
        try {
          if (!g) await bulk('addProject', p.id, [u.username]);
          else if (!g.lead) await bulk('addProject', p.id, [u.username], { lead: true });
          else { if (!confirm(`Remove ${u.username} from ${p.name}? They lose the folder access that came from this project.`)) return; await bulk('removeProject', p.id, [u.username]); }
          refresh(!g ? `${u.username} added to ${p.name}` : !g.lead ? `${u.username} is now lead of ${p.name}` : `${u.username} removed from ${p.name}`);
        } catch (er) { toast(er.message); }
      });
    });
    if (SEL.size) {
      const users = [...SEL], who = `${users.length} member${users.length > 1 ? 's' : ''}`;
      const run = async (fn, msg) => { try { await fn(); refresh(msg); } catch (e) { toast(e.message); } };
      $('#bk-role').onchange = e => { const v = e.target.value; if (!v) return; const r = roleById(v); if (!confirm(v === '_none' ? `Detach the role from ${who}? They keep their current permissions.` : `Give ${who} the role “${r.name}”? Their permissions, modes and models will be replaced by the role's.`)) { e.target.value = ''; return; } run(() => bulk('role', v === '_none' ? '' : v, users), 'Role updated'); };
      $('#bk-proj').onchange = e => { const v = e.target.value; if (v) run(() => bulk('addProject', v, users), `${who} added to ${projById(v).name}`); };
      $('#bk-rproj').onchange = e => { const v = e.target.value; if (!v) return; if (!confirm(`Remove ${who} from ${projById(v).name}?`)) { e.target.value = ''; return; } run(() => bulk('removeProject', v, users), 'Removed from project'); };
      $('#bk-srv').onchange = e => { const v = e.target.value; if (!v) return; if (!confirm(`Remove every direct folder and project membership of ${who} on ${v}? Folders granted by a role stay — change the role for those.`)) { e.target.value = ''; return; } run(() => bulk('clearServer', v, users), `Access on ${v} removed`); };
      $('#bk-dis').onclick = () => { if (confirm(`Disable ${who}? They are signed out at once.`)) run(() => bulk('disable', null, users), 'Disabled'); };
      $('#bk-en').onclick = () => run(() => bulk('enable', null, users), 'Enabled');
      $('#bk-clr').onclick = () => { SEL.clear(); rerender(); };
    }
  }

  // one member × one server: every folder they can use there, where it comes from, add/remove
  function serverDrawer(u, server, done) {
    const g = cellGrants(u, server);
    const src = x => x.via === 'direct' ? '<span class="ax-src direct">Direct</span>' : x.via === 'role' ? `<span class="ax-src role">Role · ${esc((roleById(x.role) || {}).name || x.role)}</span>` : `<span class="ax-src project">Project · ${esc((projById(x.project) || {}).name || '')}${x.lead ? ' ★' : ''}</span>`;
    const entry = f => (server === ME.server ? '' : server + ':') + f;
    openDrawer(`<div class="dh"><div class="avatar">${esc(u.username[0])}</div><div style="flex:1"><b>${esc(u.username)} on ${esc(server)}</b><div class="small dim">Folders this member can use on this server, and why</div></div><button class="ib" data-close>${ic('x')}</button></div>
      <div class="db">
        <div class="fsec"><div class="fl">Effective access</div><div class="card" style="padding:4px 14px">${g.length ? `<ul class="ax-gl">${g.map((x, i) => `<li><span class="mono" title="${esc(x.folder)}">${esc(short(x.folder))}</span>${wide(x.folder) ? '<span class="pill err">whole home</span>' : ''}${src(x)}${x.via === 'role' ? '' : `<button class="ax-x" data-rm="${i}" title="Remove">${ic('x', 'sm')}</button>`}</li>`).join('')}</ul>` : '<div class="small dim" style="padding:12px 0">No access on this server yet.</div>'}</div>
          <div class="small dim" style="margin-top:6px">Role folders change for everyone in the role — edit them under <b>Roles</b>.</div></div>
        <div class="fsec"><div class="fl">Give a folder</div>
          <div style="display:flex;gap:6px"><select class="sel" id="sd-pick" style="flex:1"><option value="">loading…</option></select></div>
          <div style="display:flex;gap:6px;margin-top:6px"><input type="text" id="sd-path" class="mono" placeholder="/path/to/folder" style="flex:1"><button class="btn pri" id="sd-add">${ic('plus', 'sm')}Add</button></div></div>
        ${A.projects.filter(p => p.server === server).length ? `<div class="fsec"><div class="fl">Or add to a project on ${esc(server)}</div><div class="chipset">${A.projects.filter(p => p.server === server).map(p => { const in_ = u.grants.some(x => x.via === 'project' && x.project === p.id); return `<button class="btn ${in_ ? '' : ''}" data-ap="${esc(p.id)}" ${in_ ? 'disabled' : ''}><i style="width:8px;height:8px;border-radius:50%;display:inline-block;background:${esc(p.color)}"></i>${esc(p.name)}${in_ ? ' ✓' : ''}</button>`; }).join('')}</div></div>` : ''}
      </div><div class="df"><button class="btn ghost" data-close>Close</button></div>`, d => {
      api('/api/folders?server=' + encodeURIComponent(server)).then(f => { $('#sd-pick').innerHTML = '<option value="">Pick a known folder…</option>' + f.map(x => `<option>${esc(x)}</option>`).join(''); }).catch(e => { $('#sd-pick').innerHTML = `<option value="">(${esc(e.message)})</option>`; });
      $('#sd-pick').onchange = e => { $('#sd-path').value = e.target.value; };
      const after = async msg => { closeDrawer(); await done(msg); };
      $('#sd-add').onclick = async () => { const v = $('#sd-path').value.trim(); if (!v) return toast('Pick or type a folder');
        if (wide(v) && !confirm('This gives access to a whole home folder. Continue?')) return;
        try { await bulk('addFolder', entry(v), [u.username]); after('Folder added'); } catch (e) { toast(e.message); } };
      d.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const x = g[+b.dataset.rm];
        try { if (x.via === 'direct') await bulk('removeFolder', entry(x.folder), [u.username]); else { if (!confirm(`Remove ${u.username} from the project ${(projById(x.project) || {}).name}?`)) return; await bulk('removeProject', x.project, [u.username]); } after('Access removed'); } catch (e) { toast(e.message); } });
      d.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { try { await bulk('addProject', b.dataset.ap, [u.username]); after('Added to project'); } catch (e) { toast(e.message); } });
    });
  }

  // ---------------- Roles ----------------
  const TEMPLATES = [
    { name: 'Read-only', description: 'Can look at sessions and the dashboard, cannot run Claude', kind: 'developer', perms: { ...PRESETS.readonly, files: 0 }, modes: [], models: [] },
    { name: 'Developer', description: 'Chats and starts sessions in their folders; the admin approves risky actions', kind: 'developer', perms: { ...PRESETS.developer, files: 1 }, modes: ['default', 'plan'], models: [] },
    { name: 'Senior developer', description: 'Everything a developer can, plus stop runs and approve their own actions', kind: 'developer', perms: { ...PRESETS.full, files: 1 }, modes: ['default', 'plan', 'acceptEdits', 'auto'], models: [], approvalBy: 'self' },
    { name: 'Marketing / SEO', description: 'Simple chat with marketing templates in their own workspace', kind: 'marketing', perms: { ...PRESETS.marketing, files: 1 }, modes: [], models: [] },
  ];
  function renderRoles(box) {
    const perm = k => (PERM_ALL.find(p => p[0] === k) || [k, k])[1];
    box.innerHTML = `<div class="toolbar"><span class="mute small" style="flex:1">A role is a bundle of permissions, Claude modes, models and folders. Change a role once and every member in it follows.</span><button class="btn pri" id="ax-nr">${ic('plus', 'sm')}New role</button></div>
      <div class="ax-roles">${A.roles.map(r => `<div class="ax-rc" data-r="${esc(r.id)}">
        <h3><i style="background:${esc(r.color)}"></i>${esc(r.name)}<span class="pill" style="margin-left:auto">${r.kind === 'marketing' ? 'Marketing' : 'Developer'}</span></h3>
        <p>${esc(r.description || '')}</p>
        <div class="ax-chips">${PERM_ALL.filter(p => r.perms[p[0]]).map(p => `<span class="pill acc">${esc(perm(p[0]))}</span>`).join('') || '<span class="pill">No actions</span>'}</div>
        <div class="small mute">${r.kind === 'marketing' ? 'Own workspace' : `Modes: ${r.modes.length ? r.modes.map(m => (MODE_OPTS.find(x => x[0] === m) || [0, m])[1]).join(', ') : 'none'}`} · Models: ${r.models.length ? r.models.map(m => (MODEL_OPTS.find(x => x[0] === m) || [0, m])[1]).join(', ') : 'all'} · ${r.approvalBy === 'self' ? 'self-approves' : 'admin approves'}</div>
        ${r.folders.length ? `<div class="small mute">Grants: <span class="mono">${esc(r.folders.map(short).join(', '))}</span></div>` : ''}
        <div style="display:flex;align-items:center;gap:8px;margin-top:auto"><div class="ax-av">${r.members.slice(0, 6).map(n => `<div class="avatar" title="${esc(n)}">${esc(n[0])}</div>`).join('')}</div><span class="small mute">${r.members.length ? r.members.length + ' member' + (r.members.length > 1 ? 's' : '') : 'No members yet'}</span></div>
      </div>`).join('')}
      <div class="ax-rc ax-new" id="ax-nr2">${ic('plus')}<b>New role</b><span class="small">Start from a template or from scratch</span></div></div>`;
    const done = async msg => { await load(); toast(msg); renderRoles(box); };
    $('#ax-nr').onclick = $('#ax-nr2').onclick = () => roleDrawer(null, done);
    box.querySelectorAll('[data-r]').forEach(c => c.onclick = () => roleDrawer(roleById(c.dataset.r), done));
  }

  function roleDrawer(r, done) {
    const isNew = !r;
    r = r ? JSON.parse(JSON.stringify(r)) : { name: '', description: '', color: '#2f6fde', kind: 'developer', perms: { ...PRESETS.developer, files: 1 }, modes: ['default', 'plan'], models: [], approvalBy: 'admin', folders: [], members: [] };
    openDrawer(`<div class="dh"><i style="width:14px;height:14px;border-radius:50%;background:${esc(r.color)};display:inline-block" id="rd-dot"></i><div style="flex:1"><b>${isNew ? 'New role' : esc(r.name)}</b><div class="small dim">${isNew ? 'Members get exactly these settings' : `${r.members.length} member${r.members.length === 1 ? '' : 's'} · changes apply to all of them`}</div></div><button class="ib" data-close>${ic('x')}</button></div>
      <div class="db">
        ${isNew ? `<div class="fsec"><div class="fl">Start from</div><div class="chipset" id="rd-tpl">${TEMPLATES.map((t, i) => `<button class="btn" data-t="${i}">${esc(t.name)}</button>`).join('')}</div></div>` : ''}
        <div class="fsec"><div class="fl">Name</div><div class="ax-cols"><input type="text" id="rd-name" value="${esc(r.name)}" placeholder="e.g. Frontend developer" style="flex:1"><input type="color" id="rd-color" value="${esc(r.color)}"></div></div>
        <div class="fsec"><div class="fl">Description</div><input type="text" id="rd-desc" value="${esc(r.description || '')}" placeholder="Who is this for?" style="width:100%"></div>
        <div class="fsec"><div class="fl">Account type</div><div class="seg" id="rd-kind"><button data-k="developer">${ic('term', 'sm')} Developer</button><button data-k="marketing">${ic('sparkle', 'sm')} Marketing / SEO</button></div></div>
        <div class="fsec"><div class="fl">Permissions</div><div class="card" style="padding:4px 14px" id="rd-perms">${PERM_ALL.map(([k, l, ds]) => `<div class="prow"><div class="pt"><b>${l}</b>${ds ? `<div>${ds}</div>` : ''}</div><label class="switch"><input type="checkbox" data-k="${k}"><span></span></label></div>`).join('')}</div></div>
        <div class="fsec"><div class="fl">Approvals</div><div class="card" style="padding:4px 14px"><div class="prow"><div class="pt"><b>Admin approves Claude’s actions</b><div>Off = members approve their own commands and file changes</div></div><label class="switch"><input type="checkbox" id="rd-appr"><span></span></label></div></div></div>
        <div class="fsec" id="rd-modesec"><div class="fl">Permission modes Claude may use</div><div class="chipset" id="rd-modes">${MODE_OPTS.map(([v, l]) => `<label><input type="checkbox" value="${v}">${l}</label>`).join('')}</div></div>
        <div class="fsec"><div class="fl">Models <span class="dim">none selected = all models</span></div><div class="chipset" id="rd-models">${MODEL_OPTS.map(([v, l]) => `<label><input type="checkbox" value="${v}">${l}</label>`).join('')}</div></div>
        <div class="fsec"><div class="fl">Folders everyone in this role gets <span class="dim">one per line · other servers: <span class="mono">server:/path</span></span></div>
          <textarea id="rd-fold" class="mono" style="width:100%;min-height:66px" placeholder="optional — e.g. /var/www/shared-docs">${esc(r.folders.join('\n'))}</textarea>
          <div style="display:flex;gap:6px;margin-top:6px"><select class="sel" id="rd-srv" style="width:130px">${A.servers.map(s => `<option>${esc(s.name)}</option>`).join('')}</select><select class="sel" id="rd-pick" style="flex:1"><option value="">+ Add a known folder…</option></select></div></div>
        <div class="fsec"><div class="fl">Members</div><div class="chipset" id="rd-mem">${A.users.map(u => `<label title="${u.accessRole && u.accessRole !== r.id ? 'now: ' + esc((roleById(u.accessRole) || {}).name || '') : ''}"><input type="checkbox" value="${esc(u.username)}" ${r.members.includes(u.username) ? 'checked' : ''}>${esc(u.username)}${u.accessRole && u.accessRole !== r.id ? ' <span class="dim">· ' + esc((roleById(u.accessRole) || {}).name || '') + '</span>' : ''}</label>`).join('') || '<span class="small dim">No members yet</span>'}</div>
          <div class="small dim" style="margin-top:6px">Ticking a member replaces their permissions, modes and models with this role's.</div></div>
        ${isNew ? '' : `<div class="fsec"><div class="fl">Danger zone</div><button class="btn danger" id="rd-del">${ic('trash', 'sm')}Delete role</button> <span class="small dim">Members keep their current permissions and become “Custom”.</span></div>`}
      </div>
      <div class="df"><button class="btn ghost" data-close>Cancel</button><button class="btn pri" id="rd-save">${isNew ? 'Create role' : 'Save & apply'}</button></div>`, d => {
      let kind = r.kind; const perms = { ...r.perms };
      const fill = () => {
        d.querySelectorAll('#rd-kind button').forEach(b => b.classList.toggle('on', b.dataset.k === kind)); $('#rd-modesec').style.display = kind === 'marketing' ? 'none' : '';
        d.querySelectorAll('#rd-perms input').forEach(i => i.checked = !!perms[i.dataset.k]);
        d.querySelectorAll('#rd-modes input').forEach(i => i.checked = r.modes.includes(i.value)); d.querySelectorAll('#rd-models input').forEach(i => i.checked = r.models.includes(i.value));
        $('#rd-appr').checked = r.approvalBy !== 'self';
      };
      fill();
      d.querySelectorAll('#rd-kind button').forEach(b => b.onclick = () => { kind = b.dataset.k; fill(); });
      d.querySelectorAll('#rd-perms input').forEach(i => i.onchange = () => { perms[i.dataset.k] = i.checked; });
      d.querySelectorAll('#rd-tpl button').forEach(b => b.onclick = () => { const t = TEMPLATES[+b.dataset.t]; kind = t.kind; Object.keys(perms).forEach(k => delete perms[k]); Object.assign(perms, t.perms);
        r.modes = [...t.modes]; r.models = [...t.models]; r.approvalBy = t.approvalBy || 'admin'; if (!$('#rd-name').value.trim()) $('#rd-name').value = t.name; if (!$('#rd-desc').value.trim()) $('#rd-desc').value = t.description; fill(); });
      $('#rd-color').oninput = e => { $('#rd-dot').style.background = e.target.value; };
      const loadF = () => { const n = $('#rd-srv').value; api('/api/folders?server=' + encodeURIComponent(n)).then(f => { $('#rd-pick').innerHTML = '<option value="">+ Add a known folder…</option>' + f.map(x => `<option>${esc(x)}</option>`).join(''); }).catch(e => { $('#rd-pick').innerHTML = `<option value="">(${esc(e.message)})</option>`; }); };
      $('#rd-srv').onchange = loadF; loadF();
      $('#rd-pick').onchange = e => { if (!e.target.value) return; const n = $('#rd-srv').value, v = (n === ME.server ? '' : n + ':') + e.target.value, t = $('#rd-fold'); t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + v; e.target.value = ''; };
      $('#rd-save').onclick = async () => {
        const body = { name: $('#rd-name').value.trim(), description: $('#rd-desc').value.trim(), color: $('#rd-color').value, kind, perms: { ...perms },
          modes: [...d.querySelectorAll('#rd-modes input:checked')].map(x => x.value), models: [...d.querySelectorAll('#rd-models input:checked')].map(x => x.value),
          approvalBy: $('#rd-appr').checked ? 'admin' : 'self', folders: $('#rd-fold').value };
        const want = [...d.querySelectorAll('#rd-mem input:checked')].map(x => x.value);
        const add = want.filter(n => !r.members.includes(n)), drop = r.members.filter(n => !want.includes(n));
        if (add.length && !confirm(`${add.join(', ')} will get this role's permissions, modes and models (their current ones are replaced). Continue?`)) return;
        try {
          const res = await post(isNew ? '/api/roles' : '/api/roles/' + r.id, body), id = res.role.id;
          if (add.length) await bulk('role', id, add);
          if (drop.length) await bulk('role', '', drop);
          closeDrawer(); done(isNew ? 'Role created' : `Saved — applied to ${want.length} member${want.length === 1 ? '' : 's'}`);
        } catch (e) { toast(e.message); }
      };
      const del = $('#rd-del'); if (del) del.onclick = async () => { if (!confirm(`Delete the role “${r.name}”? ${r.members.length} member(s) keep their current permissions.`)) return;
        try { await post('/api/roles/' + r.id + '/delete'); closeDrawer(); done('Role deleted'); } catch (e) { toast(e.message); } };
    });
  }
})();
