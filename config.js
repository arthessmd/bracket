const db = supabase.createClient('https://ecywngrnjihvaabfuxnc.supabase.co', 'sb_publishable_Jk33FhM3D0CuF2AsRlEAjg_9157ey7o');
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const waNum = n => { let d = String(n || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); return d; };
const O = new Set();
const TROPHY = '<svg class="trophy" viewBox="0 0 64 72"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#b8841c"/></linearGradient></defs><path fill="url(#g)" d="M14 4h36v20c0 10-7 18-18 18S14 34 14 24zM14 8H4c0 12 4 18 12 20l1-6C12 21 9 17 9 13h5zM50 8h10c0 12-4 18-12 20l-1-6c5-1 8-5 8-9h-5zM28 42h8v10h-8zM18 52h28v6H18zM14 60h36v8H14z"/></svg>';
async function loadAll(id) {
  const q = (n, o) => db.from(n).select('*').eq('event_id', id).order(o);
  const [g, t] = await Promise.all([q('groups', 'position'), q('teams', 'created_at')]);
  return { G: g.data || [], T: t.data || [] };
}
function parse(txt) {
  return txt.split(/\+{5,}/).map(b => {
    const o = { players: [], subs: [] };
    b.split('\n').forEach(l => {
      const m = l.match(/^\s*([^:]+?)\s*:\s*(.*?)\s*$/); if (!m) return;
      const k = m[1].toLowerCase(), v = m[2];
      if (k == 'nama tim') o.name = v; else if (k == 'nama leader') o.leader = v;
      else if (k.includes('whatsapp')) o.phone = v; else if (k.includes('id game')) o.gid = v;
      else if (k.startsWith('nickname')) { if (v) o.players.push(v); }
      else if (k == 'cadangan') o.subs = v.split(',').map(s => s.trim()).filter(Boolean);
    });
    return o;
  }).filter(o => o.name);
}
/* ---------- detail tim ---------- */
function detHTML(t, G, admin) {
  return `<p>Leader: <b>${esc(t.leader)}</b> (ID ${esc(t.leader_game_id)})</p><ol>${t.players.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
  ${t.substitutes.length ? `<p class="mut">Cadangan: ${esc(t.substitutes.join(', '))}</p>` : ''}
  <div class="row"><button onclick="navigator.clipboard.writeText('${esc(t.whatsapp)}');this.textContent='Tersalin'">Salin ${esc(t.whatsapp)}</button><a class="btn gold" target="_blank" rel="noopener" href="https://wa.me/${waNum(t.whatsapp)}">Chat WhatsApp</a></div>
  ${admin ? `<div class="row"><select onchange="mv('${t.id}',this.value)" style="width:auto"><option value="">Tanpa grup</option>${G.map(g => `<option value="${g.id}" ${g.id == t.group_id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select><button onclick="delTeam('${t.id}')">Hapus tim</button></div>` : ''}`;
}
function showTeam(id) {
  const t = T.find(x => x.id == id); if (!t) return;
  let d = $('#dlg'); if (!d) { d = document.createElement('dialog'); d.id = 'dlg'; document.body.appendChild(d); d.onclick = e => { if (e.target == d) d.close(); }; }
  d.innerHTML = `<h3 style="margin:0 0 8px">${esc(t.name)}</h3>${detHTML(t, G, false)}<div class="row"><button onclick="this.closest('dialog').close()">Tutup</button></div>`;
  d.showModal();
}
function slot(t, i, G, admin) {
  return `<details class="slot" ${O.has(t.id) ? 'open' : ''} ontoggle="this.open?O.add('${t.id}'):O.delete('${t.id}')"><summary><i>${i + 1}</i><span>${esc(t.name)}</span></summary><div class="det">${detHTML(t, G, admin)}</div></details>`;
}
function teamList(G, T, o = {}) {
  const s = (o.q || '').toLowerCase(), f = t => (t.name + t.players.join()).toLowerCase().includes(s);
  const col = (name, ts) => `<section><h3 class="gh">${esc(name)}<small>${ts.length} tim</small></h3><div class="gl">${ts.map((t, i) => slot(t, i, G, o.admin)).join('') || '<p class="mut">Belum ada tim.</p>'}</div></section>`;
  const gs = G.filter(g => !o.cur || o.cur == 'all' || g.id == o.cur);
  let h = gs.map(g => col(g.name, T.filter(t => t.group_id == g.id && f(t)))).join('');
  const lone = T.filter(t => !G.some(g => g.id == t.group_id));
  if (o.admin && lone.length) h += col('Tanpa grup', lone);
  return `<div class="bk n${Math.min(gs.length + (o.admin && lone.length ? 1 : 0), 3) || 1}">${h}</div>`;
}
/* ---------- bracket gugur ---------- */
const sizeOf = (ev, n) => { let s = 2; const m = Math.max(ev.slots_per_group || 0, n); while (s < m) s *= 2; return s; };
function layout(ev, G, T) {
  const b = JSON.parse(JSON.stringify(ev.bracket || {})); b.g = b.g || {}; b.win = b.win || {}; b.final = b.final || null;
  const keep = {};
  G.forEach(g => {
    const ts = T.filter(t => t.group_id == g.id), ids = new Set(ts.map(t => t.id)), old = b.g[g.id] || [];
    const a = Array.from({ length: sizeOf(ev, ts.length) }, (_, k) => ids.has(old[k]) ? old[k] : null);
    const used = new Set(a.filter(Boolean)); let k = 0;
    ts.forEach(t => { if (!used.has(t.id)) { while (a[k]) k++; a[k] = t.id; } });
    keep[g.id] = a;
  });
  b.g = keep; return b;
}
function part(L, g, r, i) { return r == 0 ? [L.g[g][2 * i] || null, L.g[g][2 * i + 1] || null] : [win(L, g, r - 1, 2 * i), win(L, g, r - 1, 2 * i + 1)]; }
function win(L, g, r, i) {
  const p = part(L, g, r, i), w = L.win[`${g}:${r}:${i}`];
  if (w && p.includes(w)) return w;
  if (r == 0) { const x = p.filter(Boolean); if (x.length == 1) return x[0]; }
  return null;
}
const champ = (L, g) => win(L, g, Math.log2(L.g[g].length) - 1, 0);
function clean(L) {
  for (const k of Object.keys(L.win)) { const [g, r, i] = k.split(':'); if (!L.g[g] || !part(L, g, +r, +i).includes(L.win[k])) delete L.win[k]; }
  if (!Object.keys(L.g).map(g => champ(L, g)).includes(L.final)) L.final = null;
}
const lab = (rem, multi) => rem == 2 ? (multi ? 'Final grup' : 'Final') : rem == 4 ? 'Semifinal' : rem == 8 ? 'Perempat final' : 'Babak ' + rem;
function tree(L, gid, T, o) {
  const a = L.g[gid], S = a.length, R = Math.log2(S); let cols = '';
  for (let r = 0; r < R; r++) {
    const n = S >> (r + 1); let ms = '';
    for (let i = 0; i < n; i++) {
      const p = part(L, gid, r, i), w = win(L, gid, r, i);
      const rows = p.map((id, s) => {
        const t = id && T.find(x => x.id == id), k = 2 * i + s;
        const cl = (w && id == w ? 'w' : w && id ? 'l' : '') + (o.sel && o.sel.g == gid && o.sel.k == k && r == 0 ? ' sel' : '');
        let oc = '';
        if (o.admin) { if (o.mode == 'swap' && r == 0) oc = `tapSlot('${gid}',${k})`; else if (o.mode == 'win' && t) oc = `tapWin('${gid}',${r},${i},'${id}')`; }
        else if (t) oc = `showTeam('${id}')`;
        return `<div class="tr ${cl}" ${oc ? `onclick="${oc}"` : ''}>${r == 0 ? `<b>${k + 1}</b>` : ''}<span>${t ? esc(t.name) : (r == 0 ? 'Kosong' : '')}</span></div>`;
      }).join('');
      ms += `<div class="m ${r ? 'in' : ''} ${n == 1 ? 'x' : i % 2 ? 'b' : 't'}"><div class="mb">${rows}</div></div>`;
    }
    cols += `<div class="rnd" data-l="${lab(S >> r, o.multi)}">${ms}</div>`;
  }
  return `<div class="tree ${o.mirror ? 'rt' : ''}" style="--h:${S / 2 * 60}px">${cols}</div>`;
}
function bracketTree(L, G, T, o = {}) {
  const gs = G.filter(g => !o.cur || o.cur == 'all' || g.id == o.cur), multi = G.length > 1, all = !o.cur || o.cur == 'all';
  const nm = id => T.find(t => t.id == id)?.name;
  const fin = () => {
    const rows = G.map(g => { const c = champ(L, g.id), cl = L.final ? (c == L.final ? 'w' : 'l') : '';
      const oc = !c ? '' : o.admin ? (o.mode == 'win' ? `tapFinal('${c}')` : '') : `showTeam('${c}')`;
      return `<div class="tr ${cl}" ${oc ? `onclick="${oc}"` : ''}><span>${c ? esc(nm(c)) : 'Juara ' + esc(g.name)}</span></div>`; }).join('');
    return `<div class="fin"><div class="fb"><div class="tw8">${TROPHY}</div><div class="mb"><div class="fl">Final</div>${rows}</div>${L.final ? `<div class="champ">Juara: ${esc(nm(L.final))}</div>` : ''}</div></div>`;
  };
  const tr = (g, m) => tree(L, g.id, T, { ...o, mirror: m, multi });
  if (gs.length == 2) return `<div class="sc"><div class="inn"><div class="gh2"><span>${esc(gs[0].name)}</span><span>${esc(gs[1].name)}</span></div><div class="tw">${tr(gs[0], false)}${fin()}${tr(gs[1], true)}</div></div></div>`;
  let h = gs.map(g => `<div class="sc"><div class="inn solo"><h3 class="gh">${esc(g.name)}</h3>${tr(g, false)}${!multi && champ(L, g.id) ? `<div class="champ" style="margin-top:14px">Juara: ${esc(nm(champ(L, g.id)))}</div>` : ''}</div></div>`).join('');
  if (multi && all && gs.length > 2) h += `<div class="finrow">${fin()}</div>`;
  return h;
}
