/* =====================================================================
   Arthes Bracket - koneksi, mesin bracket, dan tampilan bersama
   ===================================================================== */
const db = supabase.createClient('https://ecywngrnjihvaabfuxnc.supabase.co', 'sb_publishable_Jk33FhM3D0CuF2AsRlEAjg_9157ey7o');

/* ---------- util ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const digits = s => String(s || '').replace(/\D/g, '');
const hasNum = s => digits(s).length >= 8;
const waNum = n => { let d = digits(n); if (d.startsWith('0')) d = '62' + d.slice(1); return d; };
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c == 'x' ? r : (r & 3 | 8)).toString(16); }));
const evLink = id => new URL('bracket.html?e=' + id, location.href).href;
const fmtTime = ts => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/* data bersama (diisi oleh halaman) */
let T = [];      // daftar tim
let C = null;    // hasil hitung bracket (calc)

const IC = {
  share: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 16a3 3 0 0 0-2 .8l-7-4a3 3 0 0 0 0-1.6l7-4A3 3 0 1 0 15 5a3 3 0 0 0 .1.8l-7 4a3 3 0 1 0 0 4.4l7.1 4.1A3 3 0 1 0 18 16z"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10v4H7zM5 8h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2zm4 6v4h6v-4z"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 10V8a6 6 0 1 1 12 0v2h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h8V8a4 4 0 1 0-8 0z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>'
};
const TROPHY = '<svg class="trophy" viewBox="0 0 64 72"><path fill="#f17d3d" d="M14 4h36v20c0 10-7 18-18 18S14 34 14 24zM14 8H4c0 12 4 18 12 20l1-6C12 21 9 17 9 13h5zM50 8h10c0 12-4 18-12 20l-1-6c5-1 8-5 8-9h-5zM28 42h8v10h-8zM18 52h28v6H18zM14 60h36v8H14z"/></svg>';

/* ---------- toast & dialog ---------- */
let toastT;
function toast(msg, bad) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toastT); toastT = setTimeout(() => t.className = '', bad ? 6000 : 2600);
}
function dlg() {
  let d = $('#dlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'dlg'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
  return d;
}
const dlgOpen = () => !!document.querySelector('dialog[open]');
document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]');
  if (c) { navigator.clipboard?.writeText(c.dataset.copy); const o = c.innerHTML; c.textContent = 'Tersalin'; setTimeout(() => c.innerHTML = o, 1400); return; }
  if (e.target.closest('[data-close]')) e.target.closest('dialog')?.close();
});

/* ---------- parsing input tim ----------
   Format utama (satu tim per baris):  nama tim | nomor perwakilan | nama perwakilan (opsional)
   Format lama pendaftaran ("Nama Tim : ...", dipisah +++++) juga masih dibaca. */
function parseTeams(txt) {
  txt = String(txt || '').replace(/\r/g, '');
  if (/nama\s*tim\s*:/i.test(txt)) return parseOld(txt);
  const seen = new Set(), out = [];
  txt.split('\n').forEach(line => {
    line = line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim(); if (!line) return;
    const p = line.split('|').map(s => s.trim());
    const name = p[0]; if (!name) return;
    const k = name.toLowerCase(); if (seen.has(k)) return; seen.add(k);
    out.push({ name, phone: p[1] || '', rep: p[2] || '' });
  });
  return out;
}
function parseOld(txt) {
  return txt.split(/\+{5,}/).map(b => {
    const o = { name: '', phone: '', rep: '' };
    b.split('\n').forEach(l => {
      const m = l.match(/^\s*([^:]+?)\s*:\s*(.*?)\s*$/); if (!m) return;
      const k = m[1].toLowerCase(), v = m[2];
      if (k == 'nama tim') o.name = v; else if (k == 'nama leader') o.rep = v; else if (k.includes('whatsapp')) o.phone = v;
    });
    return o;
  }).filter(o => o.name);
}
/* baris tim siap-insert; created_at dibuat berurutan supaya urutan seed stabil */
function teamRows(list, eventId, startMs) {
  const base = startMs || Date.now();
  return list.map((o, i) => ({ id: uid(), event_id: eventId, name: o.name, leader: o.rep || '', whatsapp: o.phone || '', created_at: new Date(base + i).toISOString() }));
}

/* =====================================================================
   MESIN BRACKET (single elimination)
   State  S = { v:2, seeds:[teamId,...], res:{ "r:i": { p:[a,b], s:[skorA,skorB], w:idPemenang } } }
   ===================================================================== */
const pow2 = n => { let s = 2; while (s < n) s *= 2; return s; };
function seedOrder(S) { let o = [1]; while (o.length < S) { const m = o.length * 2; o = o.flatMap(x => [x, m + 1 - x]); } return o; }
const roundName = (r, R) => r == R - 1 ? 'Final' : r == R - 2 ? 'Semifinal' : 'Babak ' + (r + 1);

/* hitung seluruh bracket dari state */
function calc(S, teams) {
  const tmap = {}; teams.forEach(t => tmap[t.id] = t);
  const seedOf = {}; S.seeds.forEach((id, k) => seedOf[id] = k + 1);
  const n = S.seeds.length, size = pow2(n), R = Math.log2(size), ord = seedOrder(size);
  const rounds = [], keep = {}; let prev = null;
  for (let r = 0; r < R; r++) {
    const cnt = size >> (r + 1), row = [];
    for (let i = 0; i < cnt; i++) {
      let a, b;
      if (r == 0) { a = S.seeds[ord[2 * i] - 1] || null; b = S.seeds[ord[2 * i + 1] - 1] || null; }
      else { a = prev[2 * i].w; b = prev[2 * i + 1].w; }
      const m = { r, i, key: r + ':' + i, a, b, w: null, sa: null, sb: null, bye: false, ready: false, num: 0 };
      if (r == 0 && ((a && !b) || (!a && b))) { m.bye = true; m.w = a || b; }
      else if (a && b) {
        m.ready = true;
        const rec = S.res[m.key];
        if (rec && rec.p && rec.p[0] == a && rec.p[1] == b) {
          m.sa = rec.s?.[0] ?? null; m.sb = rec.s?.[1] ?? null;
          m.w = (rec.w == a || rec.w == b) ? rec.w : null;
          keep[m.key] = rec;
        }
      }
      row.push(m);
    }
    rounds.push(row); prev = row;
  }
  let k = 0; rounds.flat().forEach(m => { if (!m.bye) m.num = ++k; });
  return { n, size, R, rounds, keep, tmap, seedOf, champ: n >= 2 ? rounds[R - 1][0].w : null };
}
/* rapikan state: buang id tim yang sudah tidak ada, tambah tim baru di akhir, buang hasil yang tidak valid */
function fix(raw, teams) {
  const ids = new Set(teams.map(t => t.id)), seen = new Set(), seeds = [];
  const old = raw && raw.v == 2 && Array.isArray(raw.seeds) ? raw.seeds : [];
  old.forEach(id => { if (ids.has(id) && !seen.has(id)) { seeds.push(id); seen.add(id); } });
  teams.forEach(t => { if (!seen.has(t.id)) { seeds.push(t.id); seen.add(t.id); } });
  const S = { v: 2, seeds, res: raw && raw.v == 2 && raw.res ? clone(raw.res) : {} };
  S.res = calc(S, teams).keep;
  return S;
}

/* ---------- tampilan bracket ---------- */
function bracketHTML(Cc, o = {}) {
  if (Cc.n < 2) return `<div class="none">${Cc.n ? 'Tambahkan minimal 2 tim untuk membuat bracket.' : 'Belum ada tim.'}</div>`;
  const tm = Cc.tmap, R = Cc.R, P = 86;
  const row = (id, sc, m) => {
    if (!id) return `<div class="tp empty${m.bye ? ' bye' : ''}"><i class="sd"></i><span class="nm">${m.bye ? 'BYE' : ''}</span><b class="sc"></b></div>`;
    const win = !m.bye && m.w == id, lose = !m.bye && m.w && !win;
    return `<div class="tp${win ? ' win' : ''}${lose ? ' lose' : ''}" data-t="${id}"><i class="sd">${Cc.seedOf[id]}</i><span class="nm">${esc(tm[id]?.name || '?')}</span><b class="sc">${sc ?? ''}</b></div>`;
  };
  const cols = Cc.rounds.map((ms, r) => `<div class="rnd">${ms.map((m, i) => {
    const kind = r == R - 1 ? 'x' : (i % 2 ? 'b' : 't'), clk = o.admin && m.ready;
    return `<div class="mt ${kind}${r ? ' in' : ''}${clk ? ' clk' : ''}" ${clk ? `data-m="${m.key}" title="Klik untuk mengisi skor"` : ''}>${m.num ? `<span class="num">${m.num}</span>` : ''}<div class="mx">${row(m.a, m.sa, m)}${row(m.b, m.sb, m)}</div></div>`;
  }).join('')}</div>`).join('');
  const head = Cc.rounds.map((_, r) => `<div>${roundName(r, R)}</div>`).join('');
  return `<div class="bw"><div class="bin"><div class="rh">${head}</div><div class="bt" style="height:${Cc.size / 2 * P}px">${cols}</div></div></div>`;
}
/* sorot semua kotak tim yang sama saat kursor di atas salah satunya */
function wireHover(root) {
  root.addEventListener('mouseover', e => { const t = e.target.closest('.tp[data-t]'); if (t) root.querySelectorAll(`.tp[data-t="${t.dataset.t}"]`).forEach(x => x.classList.add('hl')); });
  root.addEventListener('mouseout', e => { const t = e.target.closest('.tp[data-t]'); if (t) root.querySelectorAll('.tp.hl').forEach(x => x.classList.remove('hl')); });
}
function toolsHTML(extra = '') {
  return `<div class="tools"><div class="tb">${extra}<span class="live" id="live"><i></i>LIVE <em id="lt"></em></span><button title="Layar penuh" onclick="fs()">${IC.expand}</button><button title="Cetak" onclick="window.print()">${IC.print}</button></div></div>`;
}
function fs() { const el = $('#bwrap'); if (!el) return; if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen?.(); }
function setLive(ok) { const l = $('#live'); if (!l) return; l.classList.toggle('off', !ok); const t = $('#lt'); if (t) t.textContent = ok ? fmtTime(Date.now()) : 'terputus'; }

function infoHTML(ev, n) {
  const rows = [['Peserta', n], ['Format', 'Single Elimination'], ['Game', ev.game], ['Mulai', ev.start_time]].filter(r => r[1] !== '' && r[1] != null);
  const org = ev.organizer || 'Arthes';
  return `<section class="info"><dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
  <div class="org"><span class="av">${esc(org.trim().charAt(0).toUpperCase())}</span><div><small>Diselenggarakan oleh</small><b>${esc(org)}</b></div></div></section>`;
}
function champHTML(Cc) {
  if (!Cc || Cc.n < 2 || !Cc.champ) return '';
  const t = Cc.tmap[Cc.champ]; if (!t) return '';
  return `<div class="champ" data-t="${t.id}">${TROPHY}<div><small>Juara</small><b>${esc(t.name)}</b></div></div>`;
}

/* ---------- dialog kontak tim ---------- */
function contactHTML(t) {
  const ok = hasNum(t.whatsapp);
  return `<div class="lbl">Perwakilan</div><div class="rep">${esc(t.leader || '-')}</div>
  <div class="lbl">Nomor perwakilan</div>
  ${t.whatsapp ? `<div class="num-big">${esc(t.whatsapp)}</div>` : '<div class="mut" style="margin-bottom:10px">Nomor belum diisi</div>'}
  ${t.whatsapp ? `<div class="row" style="margin-top:0"><button class="btn" data-copy="${esc(t.whatsapp)}">Salin nomor</button>${ok ? `<a class="btn or" target="_blank" rel="noopener" href="https://wa.me/${waNum(t.whatsapp)}">${IC.wa} Chat WhatsApp</a>` : ''}</div>` : ''}`;
}
function showTeam(id) {
  const t = T.find(x => x.id == id); if (!t) return;
  const sd = C?.seedOf?.[id], d = dlg(); d.onclick = null; d.oninput = null;
  d.innerHTML = `<div class="dh"><h3>${esc(t.name)}</h3>${sd ? `<span class="bd">Seed ${sd}</span>` : ''}</div><div class="db">${contactHTML(t)}</div><div class="df"><button class="btn" data-close>Tutup</button></div>`;
  d.showModal();
}

/* ---------- pesan galat yang ramah ---------- */
function dbError(e) {
  const m = e?.message || String(e);
  if (/column|relation|does not exist|schema cache/i.test(m)) return 'Database belum diperbarui. Jalankan schema.sql di Supabase > SQL Editor, lalu muat ulang. (' + m + ')';
  return m;
}
