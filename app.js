/* MNTL. Daily. Plain JavaScript, no libraries, no server, no tracking.
   Everything a person writes stays in this browser: text in localStorage, photos in IndexedDB. */

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/* A day runs 3am to 3am, so a midnight entry belongs to the day you just had. */
const dayOf = t => { const d = new Date(t); d.setHours(d.getHours() - 3); return ymd(d); };
const today = () => dayOf(Date.now());
const D = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const plus = (k, n) => { const d = D(k); d.setDate(d.getDate() + n); return ymd(d); };
const gap = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const weekOf = k => plus(k, -((D(k).getDay() + 6) % 7));
/* English speakers get their own country's date style; everyone else gets their phone's. */
const loc = () => /^en/i.test(navigator.language || 'en') ? ({ NZ: 'en-NZ', AU: 'en-AU', US: 'en-US', CA: 'en-CA', GB: 'en-GB', IE: 'en-IE' })[country()] : undefined;
const FM = new Map(); /* date formats are slow to make, so each is made once */
const fmt = (k, o) => { const l = loc(), id = l + JSON.stringify(o); let f = FM.get(id); if (!f) FM.set(id, f = new Intl.DateTimeFormat(l, o)); return f.format(D(k)); };
const dname = k => fmt(k, { weekday: 'long' });
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (a, seed) => a[hash(seed) % a.length];
const words = s => (String(s || '').match(/[\p{L}\p{N}’']+/gu) || []).length;
const num = n => n.toLocaleString();
const n1 = (n, w, p) => `${num(n)} ${n === 1 ? w : p || w + 's'}`;
const ago = k => { const n = gap(k, today()); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 14 ? `${n} days ago` : n < 60 ? `${Math.round(n / 7)} weeks ago` : n < 330 ? `${Math.round(n / 30.4)} months ago` : n < 400 ? 'A year ago' : `${(n / 365).toFixed(1)} years ago`; };
const CHEV = '<svg class="cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const STARI = 'M12 4l2.400 5.200 5.600.6-4.200 3.800 1.200 5.600-5-2.900-5 2.900 1.200-5.600L4 9.800l5.600-.6z';
const HOSTED = /(^|\.)github\.io$|^localhost$|^127\.|staymntl\.com$/.test(location.hostname);

/* ---------- Saved state ---------- */
const KEY = 'mntl-daily';
const FRESH = () => ({ v: 1, on: false, name: '', goals: [], pace: 2, why: '', gl: [], glSeen: '', ai: null, aiN: null, cMan: '', cSeen: '', theme: 'auto', sound: true, haptic: true, rem: { amOn: false, am: '08:00', pmOn: false, pm: '20:30' }, entries: [], moves: [], letters: [], got: {}, breaths: 0, plan: null, edge: null, draft: null, lock: null, recap: '', saved: 0, tip: 0, skin: 0, pet: { name: '', hat: '', eye: '', top: '', neck: '', hand: '', feet: '', pal: '', best: 0, fresh: [], seen: null, stage: 0 }, plays: [], habits: [], hlog: {}, bday: {}, sess: [], best: {}, set: null, phone: null, lvSeen: 0, checks: [], world: { cards: [], home: '', set: 0 }, auto: 0 });
/* Worked out from the phone's time zone each time the app opens, so it follows people when they travel. No location access needed. */
const country = () => S.cMan || guess();
let gsAt = -1e9, gsV = ''; function guess() { const n = performance.now(); if (n - gsAt > 5000 || document.hidden) { gsV = place(); gsAt = n; } return gsV; }
function place() {
  let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { }
  if (/Auckland|Chatham/.test(z)) return 'NZ'; if (/^Australia/.test(z)) return 'AU';
  if (/Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit/.test(z)) return 'CA';
  if (/New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Honolulu|Detroit|Boise|Indiana|Kentucky/.test(z)) return 'US';
  if (/London|Belfast|Jersey|Guernsey|Isle_of_Man/.test(z)) return 'GB'; if (/Dublin/.test(z)) return 'IE'; return 'XX';
}
let S = FRESH(), memOnly = false, ver = 0;
function load() { try { let r = localStorage.getItem(KEY), o = r ? JSON.parse(r) : null; try { const n = APP && APP.state && APP.state(), p = n && JSON.parse(n); if (p && (p.at || 0) > ((o && o.at) || 0)) o = p; } catch { } /* whichever copy is newer */ if (o) { const f = FRESH(); S = { ...f, ...o, rem: { ...f.rem, ...o.rem }, pet: { ...f.pet, ...o.pet }, world: { ...f.world, ...o.world } }; if (o.focus && !(o.goals || []).length) S.goals = [{ steady: 'think', brave: 'back', start: 'start', people: 'people', rough: 'rough' }[o.focus]].filter(Boolean); } localStorage.setItem(KEY + '-t', '1'); } catch { memOnly = true; } }
let saving = 0;
/* Writing waits a moment so typing never stutters, and always happens before the app is hidden or closed. */
function save() { ver++; if (!saving) saving = setTimeout(flush, 180); }
let mT = 0, mJ = ''; function mirror(j) { if (!APP || !APP.keepState) return; mJ = j; if (document.hidden) return sendMirror(); if (!mT) mT = setTimeout(sendMirror, 500); }
function sendMirror() { clearTimeout(mT); mT = 0; if (mJ) { try { APP.keepState(mJ); } catch { } mJ = ''; } }
function flush() { if (!saving) return; clearTimeout(saving); saving = 0; widgetLater(); autoLater(); S.at = Date.now(); const j = JSON.stringify(S); mirror(j); try { localStorage.setItem(KEY, j); } catch { if (!memOnly) toast('This browser isn’t letting the app save. Back up from Settings.'); memOnly = true; } }
addEventListener('pagehide', flush); addEventListener('freeze', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); sendMirror(); } else widgetLater(); }); addEventListener('pagehide', sendMirror);

/* Photos, and the few settings the reminder worker needs, live in IndexedDB. */
let DB; const idb = () => DB ||= new Promise((ok, no) => { const q = indexedDB.open(KEY, 1); q.onupgradeneeded = () => { q.result.createObjectStore('photos'); q.result.createObjectStore('kv'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const db = async (st, fn, mode = 'readonly') => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction(st, mode), r = fn(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
const putPhoto = (id, b) => db('photos', s => s.put(b, id), 'readwrite'), getPhoto = id => db('photos', s => s.get(id)), delPhoto = id => db('photos', s => s.delete(id), 'readwrite').catch(() => { });
async function shrink(file) { const u = URL.createObjectURL(file), im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return new Promise(r => c.toBlob(r, 'image/jpeg', .82)); }
const paintPhotos = root => $$('img[data-ph]', root).forEach(async im => { try { const b = await getPhoto(im.dataset.ph); b ? (im.src = URL.createObjectURL(b), im.onload = () => URL.revokeObjectURL(im.src)) : im.remove(); } catch { im.remove(); } });

/* ---------- The numbers, always worked out from what's saved ---------- */
let memo, memoV = -1;
function stats() {
  if (memoV === ver + today()) return memo; memoV = ver + today();
  const E = S.entries, M = S.moves, P = S.plays, t = today(), pd = {}, add = (k, n) => pd[k] = (pd[k] || 0) + n;
  E.forEach(e => add(e.day, e.type === 'reflect' ? 30 : 10)); M.forEach(m => m.src !== 'play' && add(m.day, m.src === 'edge' ? 100 : 15)); P.forEach(p => add(p.day, p.pts)); S.sess.forEach(s => add(s.day, s.min)); S.letters.forEach(l => add(dayOf(l.ts), 10)); for (const k in S.bday) add(k, S.bday[k] * 5); new Set(S.checks.map(c => c.day)).forEach(k => add(k, 5)); S.world.cards.forEach(c => add(c.day, 10));
  let hab = 0; for (const k in S.hlog) S.habits.forEach(h => { if (hFull(h, k)) { hab++; add(k, 5); } });
  const act = new Set(Object.keys(pd)), list = [...act].sort();
  /* A run forgives two rest days in any seven. Missing a day never wipes you out. */
  const runTo = end => { let n = 0, k = end, miss = []; const first = list[0]; while (first && k >= first) { if (act.has(k)) n++; else if (k !== t) { miss = miss.filter(x => gap(k, x) < 7); miss.push(k); if (miss.length > 2) break; } k = plus(k, -1); } return n; };
  let best = 0; list.forEach(k => { if (!act.has(plus(k, 1))) best = Math.max(best, runTo(k)); });
  const now = runTo(t); let back = 0; for (let i = 1; i < list.length; i++) if (gap(list[i - 1], list[i]) >= 7) back++;
  const wk = {}; for (const k in pd) { const w = weekOf(k); wk[w] = (wk[w] || 0) + pd[k]; } let beat = 0; for (const w in wk) { const p = wk[plus(w, -7)]; if (p && wk[w] > p) beat++; }
  const pts = Object.values(pd).reduce((x, y) => x + y, 0);
  memo = {
    act, pd, wk, beat, pts, hab, days: act.size, run: Math.max(best, now), now, back, moves: M.length, plays: P.filter(p => p.slot !== 'sweep').length, sweeps: P.filter(p => p.slot === 'sweep').length, quick: S.best.reflex && S.best.reflex < 300 ? 1 : 0,
    words: E.reduce((n, e) => n + words(e.text) + (e.wins || []).reduce((x, y) => x + words(y), 0), 0), wins: E.reduce((n, e) => n + (e.wins || []).filter(Boolean).length, 0),
    kinds: new Set(M.map(m => m.kind).filter(k => KINDS[k])).size, twice: M.filter(m => m.twice).length, people: M.filter(m => m.kind === 'people').length, edges: M.filter(m => m.src === 'edge').length,
    heavy: E.filter(e => e.mood === 0).length, breaths: S.breaths, letters: S.letters.length, opened: S.letters.filter(l => l.read).length, feels: new Set(E.flatMap(e => e.feels || [])).size,
    keepy: (S.pet && S.pet.best) || 0, walks: S.world.cards.length, places: new Set(S.world.cards.map(c => c.p)).size, checks: S.checks.length, early: M.filter(m => { const h = new Date(m.ts).getHours(); return h >= 4 && h < 8; }).length
  };
  let lv = 0, need = 100, base = 0; while (pts >= base + need && lv < LEVELS.length - 1) { base += need; lv++; need = Math.round(need * 1.25 / 10) * 10; }
  memo.lv = lv; memo.lvP = lv === LEVELS.length - 1 ? 1 : (pts - base) / need; memo.lvLeft = base + need - pts;
  return memo;
}
const ALLM = MILES.flatMap(g => g[1]);
function newMiles() { const s = stats(), out = ALLM.filter(m => !S.got[m[0]] && s[m[3]] >= m[4]); if (out.length) { out.forEach(m => S.got[m[0]] = Date.now()); save(); } return out; }
/* Anything new to celebrate: levels first, then milestones. */
function prizes() { const s = stats(), out = []; if (s.lv > S.lvSeen) out.push({ lv: s.lv }); if (s.lv !== S.lvSeen) { S.lvSeen = Math.max(S.lvSeen, s.lv); save(); } const g = petNow().i; if (g > (S.pet.stage || 0)) { S.pet.stage = g; out.push({ grew: g }); save(); }
  const own = WEAR.filter(owns).map(w => w[0]); if (!S.pet.seen) S.pet.seen = own; const fresh = own.filter(id => !S.pet.seen.includes(id)); if (fresh.length) { S.pet.seen = [...S.pet.seen, ...fresh]; S.pet.fresh = [...(S.pet.fresh || []), ...fresh]; if (fresh.length > 2) out.push({ wear: fresh[0], many: fresh.length }); else fresh.forEach(id => out.push({ wear: id })); save(); } return out.concat(newMiles()); }
function praise() { const nm = prizes(); if (nm.length) celebrate(nm); return nm.length > 0; }
const reflected = () => S.entries.find(e => e.day === today() && e.type === 'reflect');

/* ---------- Motion: headlines rise word by word, numbers count up ---------- */
function reveal(h) {
  if (!h || RM.matches) return h; let n = 0; const box = document.createDocumentFragment(); let last = null;
  const word = (txt, tail) => { const o = document.createElement('span'), i = document.createElement('span'); o.className = 'wd'; i.style.setProperty('--i', n++); i.textContent = txt; tail && i.append(tail); o.append(i); box.append(o); last = i; };
  [...h.childNodes].forEach(c => { if (c.nodeType === 3) c.textContent.split(/(\s+)/).forEach(w => w.trim() ? word(w) : w && box.append(' ')); else if (c.nodeName === 'I' && last) last.append(c); else box.append(c); });
  h.replaceChildren(box); return h;
}
function countUp(root) { if (RM.matches) return; $$('[data-n]', root).forEach(el => { const to = +el.dataset.n, t0 = performance.now(), ms = 500 + Math.min(900, to * 12), pre = el.dataset.p || ''; if (!to) return; const f = t => { if (!el.isConnected) return; const u = Math.min(1, (t - t0) / ms); el.textContent = pre + num(Math.round(to * (1 - Math.pow(1 - u, 4)))); u < 1 && requestAnimationFrame(f); }; requestAnimationFrame(f); }); }

/* A real spring, for anything a finger lets go of. */
function spring({ from, to, v = 0, k = 320, d = 32, on, done }) { if (RM.matches) { on(to); done && done(); return () => { }; } let x = from, l = 0, dead = false; const f = t => { if (dead) return; const dt = Math.min(.032, l ? (t - l) / 1000 : .016); l = t; for (let i = 0; i < 4; i++) { v += (-k * (x - to) - d * v) * dt / 4; x += v * dt / 4; } if (Math.abs(x - to) < .5 && Math.abs(v) < 8) { on(to); done && done(); return; } on(x); requestAnimationFrame(f); }; requestAnimationFrame(f); return () => dead = true; }
const segSet = (s, b) => { $$('button', s).forEach((x, i) => { x.setAttribute('aria-pressed', x === b); if (x === b) s.style.setProperty('--i', i); }); tone('tick'); buzz(6); };

/* ---------- Finishes for the dot: earned by showing up, never sold ---------- */
const skinFor = m => SKINS.findIndex((s, i) => i && m[3] === 'days' && s[1] === m[4]);
function wear(i) { S.skin = i; save(); tone('go'); LOOK.x = 0; buzz([20, 30, 40]); }
let stills = [];
function skinStill(cv, i) { const q = Math.min(devicePixelRatio || 1, 2), b = 74; cv.width = cv.height = b * q; const c = cv.getContext('2d'), g = GL3.off ? null : GL3.draw({ w: b, h: b, R: b * .41, t: 2.4 + i, sx: 1, sy: 1, sag: 0, wob: .012, dent: 0, pt: [0, 0], ox: 0, oy: 0, sats: [], skin: i, li: 1 }); if (g) c.drawImage(g, 0, 0, GL3.W, GL3.H, 0, 0, cv.width, cv.height); else { c.fillStyle = [OR, '#e0623a', BONE, OR, '#2a2825', '#7a2408', '#a9a294'][i]; c.beginPath(); c.arc(cv.width / 2, cv.width / 2, cv.width * .41, 0, 7); c.fill(); } }

/* ---------- Layers: full screens and sheets, closed by Back, Escape or the cross ---------- */
const LAY = [];
let after = null;
function layer(html, o = {}) {
  const el = document.createElement('div'); el.className = 'layer ' + (o.cls || ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.label || 'Panel'); el.tabIndex = -1;
  el.innerHTML = html; if (o.at) { el.style.setProperty('--x', o.at[0] + 'px'); el.style.setProperty('--y', o.at[1] + 'px'); el.classList.add('wipe'); }
  el._from = document.activeElement; el._o = o; $('#layers').append(el); LAY.push(el); el.classList.add('fresh'); setTimeout(() => el.classList.remove('fresh'), 1000); GL3.quiet = performance.now() + 700; if (el.classList.contains('isSheet')) { dragSheet(el); $('#app').classList.add('back'); } else if (!o.stay) edgeBack(el);
  $('#app').inert = true; LAY.slice(0, -1).forEach(l => l.inert = true);
  try { history.pushState({ l: LAY.length }, '', location.hash || '#today'); } catch { }
  el.focus({ preventScroll: true }); return el;
}
function drop() { const el = LAY.pop(); if (!el) return; if (!LAY.some(l => l.classList.contains('isSheet'))) $('#app').classList.remove('back'); el._o.gone && el._o.gone(); el.classList.add('bye'); el.inert = true; setTimeout(() => el.remove(), RM.matches ? 0 : 340); const up = LAY[LAY.length - 1]; if (up) up.inert = false; else { $('#app').inert = false; if (drawn !== ver + today()) setTimeout(() => { if (!LAY.length && drawn !== ver + today()) render(); }, RM.matches ? 0 : 240); } wakeDots(); GL3.quiet = performance.now() + 700; try { el._from && el._from.isConnected && el._from.focus({ preventScroll: true }); } catch { } }
function close(then) { after = then || null; if (history.state && history.state.l) history.back(); else { drop(); done(); } }
function done() { const f = after; after = null; f && f(); }
addEventListener('popstate', () => { const want = (history.state && history.state.l) || 0; let hit = false; while (LAY.length > want) { drop(); hit = true; } if (hit) done(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && LAY.length && !LAY[LAY.length - 1]._o.stay) close(); });

let tt; function toast(msg, act, fn) { const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button>${esc(act)}</button>` : ''}`; t.className = 'show'; if (act) $('button', t).onclick = () => { t.className = ''; fn(); }; clearTimeout(tt); tt = setTimeout(() => t.className = '', act ? 7000 : 3600); }
/* Sheets follow your finger and can be flicked away. */
function dragSheet(el) {
  const s = $('.sheet', el), sc = $('.scrim', el); let y0 = null, x0 = 0, dy = 0, v = 0, lt = 0, on = false, H = 1;
  s.addEventListener('touchstart', e => { if (innerWidth >= 900 || e.touches.length > 1 || e.target.closest('input,textarea,.sk,.fl')) return y0 = null; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = v = 0; lt = e.timeStamp; on = false; H = s.offsetHeight; }, { passive: true });
  s.addEventListener('touchmove', e => { if (y0 === null) return; const n = e.touches[0].clientY - y0; if (!on) { if (Math.abs(e.touches[0].clientX - x0) > Math.abs(n)) return y0 = null; if (n < 4) { if (n < -4) y0 = null; return; } if ($('.sb', s).scrollTop > 0 && !e.target.closest('header,.grab')) return y0 = null; on = true; s.classList.add('drag'); } e.preventDefault(); const dt = Math.max(1, e.timeStamp - lt); v = .6 * v + .4 * (n - dy) / dt * 1000; dy = Math.max(0, n); lt = e.timeStamp; s.style.transform = `translate(-50%, ${dy}px)`; sc.style.opacity = 1 - dy / H; }, { passive: false });
  const end = () => { if (y0 === null || !on) return; y0 = null; s.classList.remove('drag'); if (v > 550 || dy > H * .34) { el.classList.add('gone'); spring({ from: dy, to: H + 40, v: Math.max(v, 500), k: 260, d: 34, on: y => { s.style.transform = `translate(-50%, ${y}px)`; sc.style.opacity = Math.max(0, 1 - y / H); } }); close(); } else spring({ from: dy, to: 0, v, k: 380, d: 34, on: y => { s.style.transform = `translate(-50%, ${y}px)`; sc.style.opacity = 1 - y / H; }, done: () => s.style.transform = '' }); };
  s.addEventListener('touchend', end); s.addEventListener('touchcancel', end);
}
/* Swipe in from the left edge to go back. */
function edgeBack(el) {
  if (standalone() === false && iOS) return; let x0 = null, dx = 0, v = 0, lt = 0;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX < 26 ? e.touches[0].clientX : null; dx = v = 0; lt = e.timeStamp; }, { passive: true });
  el.addEventListener('touchmove', e => { if (x0 === null) return; const n = Math.max(0, e.touches[0].clientX - x0), dt = Math.max(1, e.timeStamp - lt); v = .6 * v + .4 * (n - dx) / dt * 1000; dx = n; lt = e.timeStamp; el.style.transform = `translateX(${dx}px)`; }, { passive: true });
  el.addEventListener('touchend', () => { if (x0 === null) return; x0 = null; if (dx > innerWidth * .33 || (v > 600 && dx > 20)) { el.classList.add('gone'); spring({ from: dx, to: innerWidth, v, k: 240, d: 32, on: x => el.style.transform = `translateX(${x}px)` }); close(); } else if (dx) spring({ from: dx, to: 0, v, on: x => el.style.transform = x ? `translateX(${x}px)` : '' }); });
}
const sheet = (title, body, o = {}) => layer(`<div class="scrim" data-a="close"></div><div class="sheet"><div class="grab"></div><header><h2>${title}</h2><button class="ib xb" data-a="close" aria-label="Close">${X}</button></header><div class="sb">${body}</div></div>`, { cls: 'isSheet', label: title.replace(/<[^>]+>/g, ''), ...o });

/* ---------- Today ---------- */
const edgeNow = () => { const w = weekOf(today()); if (!S.edge || S.edge.w !== w) S.edge = { w, i: hash(w + 'edge') % EDGES.length, done: false }; return S.edge; };
const hello = () => { const h = new Date().getHours(); return h < 4 ? 'Still up' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'; };
function lookBack() { const t = today(), L = S.entries.filter(e => gap(e.day, t) >= 7 && !e.care && (e.mood ?? 2) >= 2 && ((e.wins || []).some(Boolean) || e.text)); return L.length ? L[hash(t + 'lb') % L.length] : null; }
/* What the app says back on its own: picked from how they said they feel. */
function backLine(e) { const low = e.mood <= 1, f = (e.feels || []).filter(x => BACK[x] && (!low || !['Excited', 'Hopeful', 'Proud', 'Brave'].includes(x))); const x = f.length && hash(e.id) % 3 ? pick(BACK[f[hash(e.id + 'f') % f.length]], e.id) : pick(BACKM[e.mood], e.id); return x; }
/* One card at most, whichever matters most right now. */
function topCard(s, t) {
  const post = S.letters.find(l => !l.read && l.open <= t), plan = S.plan && S.plan.day <= t && gap(S.plan.day, t) < 4 && !S.plan.done ? S.plan : null, dow = D(t).getDay(), n7 = Array.from({ length: 7 }, (_, i) => plus(t, -i)).filter(k => s.act.has(k)).length, lb = reflected() && lookBack();
  if (post) return `<button class="nc or" data-a="letter" data-id="${post.id}"><span><b>A letter from you just opened</b><small>Written ${ago(dayOf(post.ts)).toLowerCase()}</small></span>${CHEV}</button>`;
  if (plan) return `<section class="nc plan"><span><small>Yesterday you said</small><b>${esc(plan.text)}</b></span><div class="row"><button class="btn sm" data-a="goplan">Go</button><button class="btn t sm" data-a="planno">Not today</button></div></section>`;
  if ((dow === 0 || dow === 1) && n7 >= 3 && S.recap !== weekOf(plus(t, -1))) return `<button class="nc or" data-a="recap"><span><b>Your week is ready</b><small>${n1(n7, 'day')} you showed up</small></span>${CHEV}</button>`;
  if (APP && APP.pin && s.days >= 1 && !S.wtip && !APP.widgets()) return `<section class="nc"><span><b>Put ${esc(pn())} on your home screen</b><small>See how it’s doing, and log how you are in one tap.</small></span><div class="row"><button class="btn sm" data-a="wpin">Add it</button><button class="btn t sm" data-a="nowpin">Not now</button></div></section>`;
  if (APP && APP.folder && s.days >= 4 && !S.btip && !APP.folder()) return `<section class="nc"><span><b>Keep your journal safe</b><small>Pick a folder once and it backs itself up.</small></span><div class="row"><button class="btn sm" data-a="autob">Pick a folder</button><button class="btn t sm" data-a="noautob">Not now</button></div></section>`;
  if (HOSTED && !standalone() && s.days >= 1 && !S.tip) return `<section class="nc"><span><b>Put it on your home screen</b><small>Opens like an app, works offline, and keeps your journal safer.</small></span><div class="row"><button class="btn sm" data-a="install">Show me</button><button class="btn t sm" data-a="notip">Not now</button></div></section>`;
  const gd = goalDue(); if (gd) return `<section class="nc gck"><span><small>Once a week</small><b>${esc(gd[1])}: getting closer?</b></span><div class="g5" role="group" aria-label="Not yet to definitely">${[1, 2, 3, 4, 5].map(n => `<button data-a="goalrate" data-g="${gd[0]}" data-v="${n}" aria-label="${n} of 5"><i></i></button>`).join('')}</div><p><small>Not yet</small><small>Definitely</small></p></section>`;
  if (lb) return `<button class="nc" data-a="open" data-id="${lb.id}"><span><small>${ago(lb.day)}, you wrote</small><b>${esc(((lb.wins || []).find(Boolean) || lb.text).slice(0, 110))}</b></span>${CHEV}</button>`; return '';
}
/* Each goal gets one quick question a week, from the second week on. */
function goalDue() { const t = today(); if (stats().days < 4 || S.gl.some(x => x.day === t)) return null; const id = S.goals.find(g => { const l = S.gl.filter(x => x.g === g).pop(); return !l || gap(l.day, t) >= 7; }); return id ? GOALS.find(x => x[0] === id) : null; }
const TICK = d => `<svg viewBox="0 0 36 36" class="hr${d ? ' f' : ''}"><circle cx="18" cy="18" r="15"/><circle class="c" cx="18" cy="18" r="${d ? 17 : 0}"/><path class="t" d="M11.500 18.500l4.500 4.500 8.500-9.500"/></svg>`;
const GI = { reflex: 'M13 3L5 14h6l-1 7 8-11h-6z', hold: 'M12 12m-7 0a7 7 0 1014 0 7 7 0 10-14 0M12 9v3l2 2', good: 'M12 20s-7-4.500-7-10a4 4 0 017-2.500A4 4 0 0119 10c0 5.500-7 10-7 10z', breath: 'M4 9h10a2.500 2.500 0 10-2.500-2.500M4 13h14a2.500 2.500 0 11-2.500 2.500M4 17h7', sprint: 'M4 20l1-4L16 5l3 3L8 19z', phone: 'M8 3h8v18H8zM11 18h2', move: 'M5 12h13M12 6l6 6-6 6' };
const HANGER = 'M12 9V7.500a2 2 0 10-2-2M12 9l8.500 6.200c1 .8.500 2.300-.8 2.300H4.300c-1.300 0-1.800-1.500-.8-2.300z';
let hero;
const V = {};
V.today = root => {
  const t = today(), s = stats(), r = reflected(), w = weekOf(t), wk = Array.from({ length: 7 }, (_, i) => plus(w, i)), set = todaySet(), bo = boost(), n = set.filter(c => c.slot < 3 && c.done).length, sp = special(t, country()), due = S.habits.filter(h => hDue(h, t));
  root.innerHTML = `
  <section class="hero">
    <p class="date">${fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <h1>${sp && sp[2] ? esc(sp[2]) : hello()}${S.name ? ', ' + esc(S.name) : ''}<i>.</i></h1>
    <div class="scw${homeId() ? ' on' : ''}">${homeId() ? '<canvas id="scn" aria-hidden="true"></canvas>' : ''}<button class="orb" id="orb" aria-label="${esc(pn())}. ${r ? 'Hold to add a note' : 'Hold to start today’s reflection'}"><canvas id="dot"></canvas></button></div>
    <b id="cue">${petLine(petNow()) || (r ? 'Reflected. Hold to add a note' : S.draft && S.draft.day === t && S.draft.step ? 'Hold to pick up where you were' : `Hold ${esc(pn())} to reflect on your day`)}</b>
    <div class="hbar"><button data-a="pet"><b>${esc(pn())}</b><span>${STAGES[petNow().i][1]}</span></button><ol aria-label="This week">${wk.map(k => `<li class="${s.act.has(k) ? 'on' : ''}${k === t ? ' now' : ''}"><span class="vh">${fmt(k, { weekday: 'long' })}${s.act.has(k) ? ', done' : ''}</span></li>`).join('')}</ol><button data-a="ward" class="ib" aria-label="Wardrobe">${ICON(HANGER)}</button></div>
  </section>
  <div class="col">
  ${moodRow()}${walkStrip()}${topCard(s, t)}
  <section class="sec"><header class="sh"><h2>Today’s three</h2><span id="un">New set in ${untilNew()}</span></header>
    <div class="grp">${set.map((c, i) => `<button class="gr1 ct${c.done ? ' did' : ''}${JUST === c.slot ? ' just' : ''}" data-a="play" data-i="${i}"><i class="gi">${c.done ? TICK(1) : ICON(GI[c.g])}</i><span><b>${esc(c.t)}</b>${c.done ? '' : `<small>${esc(c.d)}</small>`}</span><em>+${c.done ? c.done.pts : Math.round(c.pts * bo)}</em></button>`).join('')}
    <div class="sw3${n === 3 ? ' did' : ''}"><span class="tri">${[0, 1, 2].map(i => `<i class="${set[i].done ? 'on' : ''}"></i>`).join('')}</span><span>${n === 3 ? 'Clean sweep' : 'Clear all three'}</span><em>+${SWEEP}</em></div></div>
    ${bo > 1 ? `<p class="fine">Points × ${+bo.toFixed(1)} for your ${s.now}-day run.</p>` : ''}</section>
  <section class="sec"><header class="sh"><h2>Habits</h2><button class="ad" data-a="newhabit" aria-label="Add a habit">${ICON('M12 5v14M5 12h14')}</button></header>
    ${due.length ? `<ul class="grp">${due.map(hRow).join('')}</ul>` : `<button class="grp gr1 mt" data-a="newhabit"><i class="gi">${ICON('M12 5v14M5 12h14')}</i><span><b>${S.habits.length ? 'Nothing due today' : 'Add your first habit'}</b><small>${S.habits.length ? 'Rest day. Or add another.' : 'Small and daily works best.'}</small></span></button>`}${S.habits.length > due.length && due.length ? `<button class="lk" data-a="allhabits">All habits</button>` : ''}</section>
  <p class="quote">${esc(pick(LINES, t + 'ln'))}<button data-a="shareline" aria-label="Share this line">${ICON('M12 15V4M8 8l4-4 4 4M5 13v7h14v-7')}</button></p>
  </div>${foot()}`;
  const o = $('#orb'), cs = getComputedStyle(document.documentElement); if (root.classList.contains('enter')) reveal($('.hero h1', root));
  if (held3) { hero = held3; held3 = null; $('#dot').replaceWith(hero.cv); hero.o.shadow = cs.getPropertyValue('--shade').trim(); hero.refresh(); hero.size(); hero.kick(); } else hero = new Dot($('#dot'), { r: .235, cy: .6, live: 1, alive: 1, shadow: cs.getPropertyValue('--shade').trim() });
  { const h = homeScene(); hero.o.back = h ? d => h.tick(d) : null; if (h) { hero.o.shadow = placeOf(h.id).shade; h.tick(hero); } thumbs(root); preWalk(); }
  const lc = lastCheck(), hm = lc ? lc.m : r && r.mood; if (petNow().v > .69) hero.mood(hm != null ? Math.max(1, hm) : 2, 1); if (JUST != null) { setTimeout(() => hero && hero.hop(.11), 350); JUST = null; } else if (root.classList.contains('enter')) setTimeout(() => hero && hero.hop(.06), 260);
  holdable(o, hero, () => { const b = o.getBoundingClientRect(), at = [b.left + b.width / 2, b.top + b.height / 2]; unlockAudio(); tone('go'); buzz([20, 40, 30]); r ? note({ at }) : reflect(at); }, ms => { if (ms < 260) { hero.boop(); tone('pop'); buzz([8, 30, 12]); return; } if (ms < 950) { const c = $('#cue'); c.textContent = 'Keep holding, it’s waking up'; c.classList.remove('nod'); void c.offsetWidth; c.classList.add('nod'); } });
};
const foot = () => `<footer class="foot"><button data-a="help">Need to talk to someone?</button></footer>`;

/* ---------- The daily reflection ---------- */
function reflect(at) {
  const t = today(), d = S.draft && S.draft.day === t ? S.draft : S.draft = { day: t, step: 0, mood: null, feels: [], wins: ['', '', ''], pi: 0, text: '', move: '', photo: null };
  const keep = () => { S.draft = d; save(); }; let dot, stopBreath;
  const L = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close. Your words are kept.">${X}</button><ol class="pips">${'<li></li>'.repeat(6)}</ol><button class="skip" id="skip">Skip</button></header><div class="stage" id="stage"></div><div class="act"><button class="btn big" id="next">Next</button></div></div>`, { cls: 'full', at, label: 'Today’s reflection', gone: () => { dot && dot.kill(); stopBreath && stopBreath(); } });
  const st = $('#stage', L), nx = $('#next', L), sk = $('#skip', L);
  const prompt = () => { if (d.ask) return d.ask; const mine = S.goals.flatMap(g => (GOALS.find(x => x[0] === g) || [, , , , , []])[5]); if (d.mood > 1 && mine.length && (hash(d.day + 'gp') + d.pi) % 2 === 0) return mine[(hash(d.day + 'pr') + d.pi) % mine.length]; const P = d.mood === 0 || d.mood === 1 ? SOFT_PROMPTS : PROMPTS; return P[(hash(d.day + 'pr') + d.pi) % P.length]; };
  const steps = [
    () => { // how are you
      const m = d.mood ?? 2;
      st.innerHTML = `<div class="s mood"><h1>How’s today been?</h1><canvas id="md"></canvas><output id="mn"><b>${MOODS[m].n}</b><span>${MOODS[m].s}</span></output><input id="mr" type="range" min="0" max="4" step="1" value="${m}" aria-label="Mood" aria-valuetext="${MOODS[m].n}"><div class="ends"><span>Heavy</span><span>Flying</span></div><fieldset class="chips"><legend>What’s in there? Pick any.</legend>${FEELS.map(f => `<button type="button" class="chip" aria-pressed="${d.feels.includes(f)}">${f}</button>`).join('')}</fieldset></div>`;
      dot = new Dot($('#md', L), { r: .27, cy: .6, live: 1, shadow: getComputedStyle(document.documentElement).getPropertyValue('--shade').trim() }); dot.mood(m); L.style.setProperty('--mg', `var(--m${m})`);
      $('#mr', L).oninput = e => { const v = +e.target.value; if (v === d.mood) return; d.mood = v; dot.mood(v); dot.hop(.03 + v * .018); L.style.setProperty('--mg', `var(--m${v})`); $('#mn', L).innerHTML = `<b>${MOODS[v].n}</b><span>${MOODS[v].s}</span>`; e.target.setAttribute('aria-valuetext', MOODS[v].n); tone('tick'); buzz(8); keep(); };
      $$('.chip', st).forEach(c => c.onclick = () => { const f = c.textContent, on = d.feels.includes(f); d.feels = on ? d.feels.filter(x => x !== f) : [...d.feels, f]; c.setAttribute('aria-pressed', !on); tone('pop'); buzz(on ? 5 : 10); dot.poke(on ? .3 : 1); keep(); });
      return () => { if (d.mood === null) d.mood = 2; };
    },
    () => { // breathe
      st.innerHTML = `<div class="s br"></div>`; nx.textContent = 'I’m ready'; stopBreath = breathing($('.br', st), () => go(1), [3, 0, 4, 0], 1, 'One breath first.');
      return () => { stopBreath(); stopBreath = null; };
    },
    () => { // three things
      const low = d.mood <= 1;
      st.innerHTML = `<div class="s wins"><h1>${low ? 'You got here. Start with that.' : 'Three things you did.'}</h1><p>${low ? 'Got up. Ate something. Answered a text. On a day like this, all of it counts.' : 'Not the big stuff. The stuff you’d usually walk straight past.'}</p>${[0, 1, 2].map(i => `<label class="win${d.wins[i] ? ' on' : ''}"><i></i><span class="vh">Thing ${i + 1}</span><textarea rows="1" maxlength="240" id="w${i}" placeholder="${(low ? ['I opened this', 'I got through the morning', 'One is plenty'] : ['I rang Mum back', 'I went for the walk anyway', 'I said what I meant'])[i]}">${esc(d.wins[i])}</textarea></label>`).join('')}</div>`;
      $$('textarea', st).forEach((a, i) => { grow(a); a.oninput = () => { const was = !!d.wins[i].trim(); d.wins[i] = a.value; grow(a); a.parentNode.classList.toggle('on', !!a.value.trim()); if (!was && a.value.trim()) { tone('coin'); buzz([10, 30, 10]); } keep(); }; a.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const n = $('#w' + (i + 1), st); n ? n.focus() : nx.click(); } }; });
    },
    () => { // write
      st.innerHTML = `<div class="s wr"><canvas id="ld" aria-hidden="true"></canvas><h1 id="pt">${esc(prompt())}</h1><div class="row"><button class="lk" id="ps">Ask me something else</button>${aiOn() && (d.feels.length || d.wins.some(Boolean)) ? '<button class="lk aib" id="pa"><i class="spark"></i>Ask about my day</button>' : ''}</div><textarea id="tx" placeholder="No one’s marking this." aria-labelledby="pt">${esc(d.text)}</textarea><div class="tools"><label class="btn q sm">${ICON('M4 7h4l2-2h4l2 2h4v12H4zM12 10a3 3 0 100 6 3 3 0 000-6')}<span id="pl">${d.photo ? 'Change photo' : 'Add a photo'}</span><input id="ph" type="file" accept="image/*" class="vh"></label><span id="wc"></span></div><div id="pv">${d.photo ? `<img data-ph="${d.photo}" alt="Your photo">` : ''}</div></div>`;
      const a = $('#tx', st), wc = () => $('#wc', st).textContent = words(a.value) ? n1(words(a.value), 'word') : ''; wc(); paintPhotos(st);
      dot = new Dot($('#ld', st), { r: .32, cy: .58, live: 1, shadow: false, glow: false }); dot.gy = .5; dot.mood(d.mood ?? 2); let lw = words(a.value);
      a.oninput = () => { d.text = a.value; wc(); keep(); dot.poke(.5); dot.sv += .012; const n = words(a.value); if (n > lw && n % 25 === 0) { const b = $('#ld', st).getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, 14, [OR], .4); dot.hop(.1); tone('pop'); buzz(10); } lw = n; };
      { const pa = $('#pa', st); if (pa) pa.onclick = () => { pa.disabled = true; pa.innerHTML = '<span class="think"><i></i><i></i><i></i></span>'; askAI('question', { mood: MOODS[d.mood ?? 2].n, feelings: d.feels, did: d.wins.filter(Boolean), here_for: goalsFor() }).then(q => { if (!pa.isConnected) return; pa.remove(); if (q && q.care) return A.help(); if (q) { d.ask = q.question; keep(); const h = $('#pt', st); h.textContent = q.question; reveal(h); tone('step'); buzz([8, 30, 8]); dot.hop(.1); } else $('#ps', st).click(); }); }; }
      $('#ps', st).onclick = () => { d.pi++; d.ask = ''; keep(); dot && dot.hop(.08); buzz(8); const h = $('#pt', st); h.classList.remove('flip'); void h.offsetWidth; h.textContent = prompt(); reveal(h); tone('tap'); };
      $('#ph', st).onchange = e => addPhoto(e.target.files[0], id => { if (d.photo) delPhoto(d.photo); d.photo = id; keep(); $('#pv', st).innerHTML = `<img data-ph="${id}" alt="Your photo">`; $('#pl', st).textContent = 'Change photo'; paintPhotos(st); });
    },
    () => { // tomorrow
      const ideas = [0, 1, 2].map(i => MOVES[(hash(d.day + 'tm') + i * 17) % MOVES.length][1]);
      st.innerHTML = `<div class="s tm"><h1>One move for tomorrow.</h1><p>Small enough that you can’t talk yourself out of it.</p><textarea id="mvx" rows="2" maxlength="160" placeholder="Tomorrow I’ll…" aria-label="Your move for tomorrow">${esc(d.move)}</textarea><div class="ideas"><span>Or borrow one</span>${ideas.map(x => `<button type="button">${esc(x)}</button>`).join('')}</div></div>`;
      const a = $('#mvx', st); a.oninput = () => { d.move = a.value; keep(); }; $$('.ideas button', st).forEach(b => b.onclick = () => { a.value = d.move = b.textContent; keep(); tone('tap'); a.focus(); });
    },
    () => { // the full stop
      nx.hidden = true; sk.hidden = true;
      st.innerHTML = `<div class="s seal"><h1>Now finish it.</h1><p>Hold ${esc(pn())} to put the full stop on ${dname(d.day)}.</p><button class="orb" id="so" aria-label="Put the full stop on ${dname(d.day)}"><canvas id="sd"></canvas></button><b class="cueb" id="sc">Hold</b></div>`;
      const cs = getComputedStyle(document.documentElement); dot = new Dot($('#sd', st), { r: .28, cy: .6, live: 1, shadow: cs.getPropertyValue('--shade').trim() }); dot.mood(d.mood ?? 2);
      holdable($('#so', st), dot, seal, ms => { if (ms < 950) $('#sc', st).textContent = 'Keep holding'; });
    }
  ];
  /* Quick is mood, three things, done. Full adds a breath, writing and tomorrow's move. */
  const order = S.pace === 1 ? [0, 2, 5] : [0, 1, 2, 3, 4, 5], last = order.length - 1; $('.pips', L).innerHTML = '<li></li>'.repeat(order.length);
  let leave;
  function show() { dot && dot.kill(); dot = null; nx.hidden = sk.hidden = false; nx.textContent = 'Next'; sk.style.visibility = d.step === 0 ? 'hidden' : ''; $$('.pips li', L).forEach((p, i) => p.className = i < d.step ? 'on' : i === d.step ? 'on now' : ''); leave = steps[order[d.step]](); st.scrollTop = 0; const h = $('h1', st); if (h) { reveal(h); h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  function go(n) { leave && leave(); leave = null; d.step = Math.max(0, Math.min(last, d.step + n)); L.style.setProperty('--sd', n < 0 ? -1 : 1); keep(); show(); }
  nx.onclick = () => { tone('step'); go(1); }; sk.onclick = () => go(1);
  $('.pips', L).onclick = e => { const i = $$('.pips li', L).indexOf(e.target); if (i >= 0 && i < d.step) go(i - d.step); };
  function seal() {
    const b = $('#so', st).getBoundingClientRect(), p0 = stats().pts, all = [...d.wins, d.text, d.move].join(' \n '), care = CARE.test(all);
    const en = { id: uid(), ts: Date.now(), day: d.day, type: 'reflect', mood: d.mood ?? 2, feels: d.feels, wins: d.wins.map(w => w.trim()).filter(Boolean), prompt: d.text.trim() ? prompt() : '', text: d.text.trim(), move: d.move.trim(), photo: d.photo };
    if (care) en.care = 1; S.entries.push(en); if (en.move) S.plan = { day: plus(d.day, 1), text: en.move }; S.draft = null; save(); active();
    dot && dot.kill(); dot = null;
    if (care) { st.innerHTML = careHTML(); return; }
    if (en.mood !== 0) FX.burst(b.left + b.width / 2, b.top + b.height / 2, 130, [OR, OR, getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()]); tone('done'); buzz([30, 50, 60]);
    const s = stats(), nm = prizes();
    st.innerHTML = `<div class="s fin"><canvas class="chr"></canvas><h1 class="day" style="--n:${dname(d.day).length}">${dname(d.day)}<i>.</i></h1><p class="ln">${esc(backLine(en))}</p><div id="air"></div><div class="tally"><div><b data-n="${s.days}">${num(s.days)}</b><span>${s.days === 1 ? 'day you’ve shown up' : 'days you’ve shown up'}</span></div><div><b data-n="${s.pts - p0}" data-p="+">+${s.pts - p0}</b><span>points</span></div></div>${en.move ? `<p class="nxt">Tomorrow: ${esc(en.move)}</p>` : ''}</div>`; cheer($('.chr', st), null, null, en.mood === 0);
    countUp(st); aiReply(en, $('#air', st)); FLY = [innerWidth / 2, innerHeight * .5]; nx.hidden = false; nx.textContent = 'Done'; nx.onclick = () => close(() => nm.length ? celebrate(nm) : firstRemind());
  }
  if (d.step >= last) d.step = last - 1; show();
}
const careHTML = () => `<div class="s care"><h1>That sounds really heavy.</h1><p>Your words are saved on this device. You don’t have to carry this on your own, though. Talking to someone can help, even if you don’t know what to say.</p>${lines()}<p>Or tell one person you trust: “I’m not doing great. Can you stay with me for a bit?”</p><button class="btn q" data-a="close">Close for now</button></div>`;
/* Swap whatever's on screen for help. No points, no confetti, no celebration behind it. */
function careNow(from) { const L = from.closest('.layer'); FX.L = []; $('.stage', L).innerHTML = careHTML(); const x = $('.act', L); x && x.remove(); $$('.skip', L).forEach(b => b.hidden = true); tone('tap'); }
function lines() { const h = HELP[country()] || HELP.XX; return `<ul class="help">${h.l.map(x => `<li><div><b>${x[0]}</b><span>${x[1]}</span></div><div class="row"><a class="btn sm" href="tel:${x[2]}">Call</a>${x[3] ? `<a class="btn q sm" href="sms:${x[2]}">Text</a>` : ''}</div></li>`).join('')}<li><div><b>findahelpline.com</b><span>Free, confidential support in your country</span></div><a class="btn q sm" href="https://findahelpline.com" target="_blank" rel="noopener">Open</a></li></ul><p class="em">If you or someone else is in danger right now, call ${h.e}.</p>`; }
const grow = a => { a.style.height = 'auto'; a.style.height = a.scrollHeight + 2 + 'px'; };
async function addPhoto(f, ok) { if (!f) return; try { const id = uid(); await putPhoto(id, await shrink(f)); ok(id); } catch { toast('That photo wouldn’t load. Try a JPG or PNG.'); } }

/* pat: seconds in, hold, out, hold. Returns a stop function. */
function breathing(box, end, pat = [3, 0, 4, 0], rounds = 3, title = '') {
  box.innerHTML = `${title ? `<h1>${title}</h1>` : ''}<canvas></canvas><output class="bw" aria-live="polite">Breathe with ${esc(pn())}</output><div class="bds">${'<i></i>'.repeat(rounds)}</div>`; title && reveal($('h1', box));
  const dot = new Dot($('canvas', box), { r: .19, cy: .56, live: 1, shadow: false }), w = $('.bw', box), B = $$('.bds i', box); let id, n = 0, dead = false;
  const say = (t, s, next, sec) => { if (dead) return; if (!sec) return next(); w.textContent = t; w.classList.remove('sf'); void w.offsetWidth; w.classList.add('sf'); if (s) { dot.ease = .09 / sec; dot.scaleTo = s; dot.kick(); } id = setTimeout(next, sec * 1000); };
  const round = () => { if (dead) return; if (n === rounds) { w.textContent = 'There you are'; tone('step'); id = setTimeout(end, 900); return; } tone('in'); buzz(12); say('In', 1.7, () => say('Hold', 0, () => { tone('out'); say('Out', .85, () => say('Hold', 0, () => { B[n].className = 'on'; n++; round(); }, pat[3]), pat[2]); }, pat[1]), pat[0]); };
  id = setTimeout(round, 700); return () => { dead = true; clearTimeout(id); dot.kill(); };
}

/* ---------- Notes and the journal ---------- */
function note(o = {}) {
  const old = o.e, t = today(); let ph = old ? old.photo : null, mood = old ? old.mood : null, wins = old && old.wins ? [...old.wins] : [], sent = false; const added = [];
  const L = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close">${X}</button><b class="ttl">${old ? 'Edit entry' : o.title || 'Quick note'}</b><button class="skip strong" id="ns">Save</button></header><div class="stage"><div class="s wr">${o.lead ? `<h1>${esc(o.lead)}</h1>` : ''}
    <label class="dt">Day <input type="date" id="nd" max="${t}" value="${old ? old.day : t}"></label>
    <fieldset class="mini"><legend class="vh">Mood</legend>${MOODS.map((m, i) => `<button type="button" class="m${i}" aria-pressed="${mood === i}"><i></i>${m.n}</button>`).join('')}</fieldset>
    ${wins.map((w, i) => `<label class="win on"><i></i><span class="vh">Thing ${i + 1}</span><textarea rows="1" class="ew">${esc(w)}</textarea></label>`).join('')}
    <textarea id="tx" placeholder="Get it out of your head." aria-label="Your note">${esc(old ? old.text : '')}</textarea>
    <div class="tools"><label class="btn q sm">${ICON('M4 7h4l2-2h4l2 2h4v12H4zM12 10a3 3 0 100 6 3 3 0 000-6')}<span>Photo</span><input id="ph" type="file" accept="image/*" class="vh"></label></div><div id="pv">${ph ? `<img data-ph="${ph}" alt="Your photo">` : ''}</div></div></div></div>`, { cls: 'full', at: o.at, label: old ? 'Edit entry' : 'Quick note', gone: () => { if (!sent) { added.forEach(delPhoto); if (!old && $('#tx', L).value.trim()) { const v = $('#tx', L).value; toast('Note not saved.', 'Bring it back', () => { note({ ...o, at: null }); const a = LAY[LAY.length - 1]; $('#tx', a).value = v; }); } } } });
  paintPhotos(L); $$('.ew', L).forEach(a => { grow(a); a.oninput = () => grow(a); }); setTimeout(() => $('#tx', L).focus({ preventScroll: true }), 450);
  $$('.mini button', L).forEach((b, i) => b.onclick = () => { mood = mood === i ? null : i; $$('.mini button', L).forEach((x, j) => x.setAttribute('aria-pressed', j === mood)); tone('tick'); });
  $('#ph', L).onchange = e => addPhoto(e.target.files[0], id => { ph = id; added.push(id); $('#pv', L).innerHTML = `<img data-ph="${id}" alt="Your photo">`; paintPhotos(L); });
  $('#ns', L).onclick = () => {
    const text = $('#tx', L).value.trim(), day = $('#nd', L).value && $('#nd', L).value <= t ? $('#nd', L).value : t; wins = $$('.ew', L).map(a => a.value.trim()).filter(Boolean);
    if (!text && !ph && mood === null && !wins.length && !o.edge) return toast('Write something first. One word is fine.');
    const care = CARE.test(text + ' ' + wins.join(' ')); sent = true;
    if (old) { if (old.photo && old.photo !== ph) delPhoto(old.photo); Object.assign(old, { text, day, mood, photo: ph, edited: Date.now() }); if (old.wins) old.wins = wins; care ? old.care = 1 : delete old.care; }
    else if (text || ph || mood !== null) { const n = { id: uid(), ts: day === t ? Date.now() : +D(day) + 432e5, day, type: 'note', mood, text, photo: ph }; if (o.edge) n.prompt = 'My stretch: ' + o.edge; else if (o.prompt) n.prompt = o.prompt; if (care) n.care = 1; S.entries.push(n); }
    if (o.edge) { S.edge.done = true; S.moves.push({ id: uid(), ts: Date.now(), day: t, text: o.edge, kind: 'courage', src: 'edge' }); }
    save(); active(); const nm = care ? [] : prizes();
    if (care && !old) return close(() => layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close">${X}</button></header><div class="stage">${careHTML()}</div></div>`, { cls: 'full', label: 'Support' }));
    tone('done'); if (o.edge) FX.burst(innerWidth / 2, innerHeight / 2, 120); close(() => nm.length ? celebrate(nm) : toast(old ? 'Changes saved.' : o.edge ? 'Stretch done. 100 points.' : 'Saved.'));
  };
}
const J = { q: '', f: 'all', v: 'list', n: 40, m: null };
const JF = [['all', 'Everything'], ['reflect', 'Reflections'], ['note', 'Notes'], ['fav', 'Starred'], ['photo', 'Photos'], ['up', 'Good days'], ['down', 'Hard days']];
function jList() {
  const q = J.q.trim().toLowerCase();
  return S.entries.filter(e => (J.f === 'all' || e.type === J.f || (J.f === 'fav' && e.fav) || (J.f === 'photo' && e.photo) || (J.f === 'up' && e.mood >= 3) || (J.f === 'down' && e.mood !== null && e.mood <= 1)) && (!q || [e.text, e.prompt, e.move, ...(e.wins || []), ...(e.feels || []), e.mood != null ? MOODS[e.mood].n : '', fmt(e.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })].join(' ').toLowerCase().includes(q))).sort((a, b) => b.day < a.day ? -1 : b.day > a.day ? 1 : b.ts - a.ts);
}
const hl = s => { const q = J.q.trim(); if (!q) return esc(s); const i = s.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length)); };
function clip(s) { const q = J.q.trim().toLowerCase(), i = q ? s.toLowerCase().indexOf(q) : -1, a = i > 80 ? i - 60 : 0; return (a ? '…' : '') + s.slice(a, a + 180) + (s.length > a + 180 ? '…' : ''); }
const item = e => { const w = (e.wins || []).filter(Boolean); return `<div class="swr" data-id="${e.id}"><button class="ent" data-a="open" data-id="${e.id}"><time><b>${D(e.day).getDate()}</b>${fmt(e.day, { weekday: 'short' })}</time><div>${e.mood != null ? `<p class="k"><i class="md m${e.mood}"></i>${MOODS[e.mood].n}${(e.feels || []).length ? `<span>${esc(e.feels.slice(0, 3).join(', '))}</span>` : ''}${e.fav ? `<em>${ICON(STARI)}<span class="vh">Starred</span></em>` : ''}</p>` : e.fav ? `<p class="k"><em>${ICON(STARI)}<span class="vh">Starred</span></em></p>` : ''}${w.length ? `<ul>${w.slice(0, 3).map(x => `<li>${hl(clip(x))}</li>`).join('')}</ul>` : ''}${e.text ? `<p>${hl(clip(e.text))}</p>` : ''}${!w.length && !e.text ? `<p class="mu">${e.photo ? 'A photo' : 'Checked in'}</p>` : ''}</div>${e.photo ? `<img data-ph="${e.photo}" alt="">` : ''}</button><div class="sa"><button data-a="jstar" data-id="${e.id}" aria-label="${e.fav ? 'Unstar' : 'Star'}">${ICON(STARI)}</button><button data-a="jdel" data-id="${e.id}" class="del" aria-label="Delete">${ICON('M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13')}</button></div></div>`; };
function jBody() {
  const box = $('#jb'); if (!box) return;
  if (J.v === 'cal') { cal(box); return; }
  const L = jList(); let mo = '';
  box.innerHTML = !S.entries.length ? `<div class="empty"><canvas id="emc"></canvas><h2>Nothing here yet.</h2><p>Your first entry takes about two minutes.</p><button class="btn" data-a="reflect">Write one</button></div>`
    : !L.length ? `<div class="empty"><h2>No match.</h2><p>Try a different word or filter.</p></div>`
      : L.slice(0, J.n).map(e => { const m = fmt(e.day, { month: 'long', year: 'numeric' }), h = m !== mo ? `<h2 class="mo">${m}</h2>` : ''; mo = m; return h + item(e); }).join('') + (L.length > J.n ? `<button class="btn q wide" data-a="older">Show older entries</button>` : '');
  if ($('#emc')) new Dot($('#emc'), { r: .28, cy: .6, live: 1, alive: 1, shadow: getComputedStyle(document.documentElement).getPropertyValue('--shade').trim() }).mood(1);
  paintPhotos(box);
}
function cal(box) {
  const t = today(); J.m = J.m || t.slice(0, 7); const first = J.m + '-01', a = weekOf(first), by = {}; S.entries.forEach(e => (by[e.day] ||= []).push(e)); const mv = new Set(S.moves.map(m => m.day)), MD = moodDays();
  const nx = D(first); nx.setMonth(nx.getMonth() + 1); const end = ymd(nx), cells = []; for (let k = a; k < end || cells.length % 7; k = plus(k, 1)) cells.push(k);
  box.innerHTML = `<div class="calh"><button class="ib" data-a="calm" data-n="-1" aria-label="Previous month">${ICON('M15 5l-7 7 7 7')}</button><h2>${fmt(first, { month: 'long', year: 'numeric' })}</h2><button class="ib" data-a="calm" data-n="1" aria-label="Next month"${end > t ? ' disabled' : ''}>${ICON('M9 5l7 7-7 7')}</button></div><div class="cal">${cells.slice(0, 7).map(k => `<span>${fmt(k, { weekday: 'narrow' })}</span>`).join('')}${cells.map(k => { const E = by[k] || [], m = MD[k]; return `<button data-a="calday" data-k="${k}" class="${k.slice(0, 7) !== J.m ? 'x ' : ''}${k === t ? 'now ' : ''}${E.length || mv.has(k) || m != null ? 'on' : ''}"${E.length ? '' : ' disabled'} aria-label="${fmt(k, { day: 'numeric', month: 'long' })}${E.length ? ', ' + n1(E.length, 'entry', 'entries') : ''}"><i class="md ${m != null ? 'm' + m : E.length ? 'm2' : mv.has(k) ? 'mv' : ''}"></i>${D(k).getDate()}</button>`; }).join('')}</div><p class="mu keyl">${MOODS.map((m, i) => `<span><i class="md m${i}"></i>${m.n}</span>`).join('')}<span><i class="md mv"></i>Moved, no entry</span></p><div id="cd1"></div>`;
}
V.journal = root => {
  const s = stats();
  root.innerHTML = `<div class="pg"><header class="ph"><h1>Journal<i>.</i></h1><p>${S.entries.length ? `${n1(S.entries.length, 'entry', 'entries')}, ${n1(s.words, 'word')}` : 'Only on this device. Only for you.'}</p></header>
  ${S.entries.length ? `<div class="jt"><label class="srch">${ICON('M11 5a6 6 0 100 12 6 6 0 000-12M16 16l4 4')}<span class="vh">Search</span><input id="jq" type="search" placeholder="Search your words" value="${esc(J.q)}"></label><button class="ib bd" data-a="jview" aria-label="${J.v === 'cal' ? 'Show as list' : 'Show as calendar'}">${J.v === 'cal' ? ICON('M5 7h14M5 12h14M5 17h14') : ICON('M5 6h14v14H5zM5 10h14M9 4v4M15 4v4')}</button></div><div class="fl"${J.v === 'cal' ? ' hidden' : ''}>${JF.map(f => `<button class="chip" data-a="jf" data-f="${f[0]}" aria-pressed="${J.f === f[0]}">${f[1]}</button>`).join('')}</div>` : ''}<div id="jb"></div></div>${foot()}`;
  if (root.classList.contains('enter')) reveal($('.ph h1', root));
  jBody(); const q = $('#jq'); if (q) q.oninput = () => { J.q = q.value; J.n = 40; if (J.v === 'cal') { J.v = 'list'; $('.fl').hidden = false; } jBody(); };
};
function openEntry(id) {
  const e = S.entries.find(x => x.id === id); if (!e) return; const mv = S.moves.filter(m => m.day === e.day);
  const L = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close">${X}</button><b class="ttl">${ago(e.day)}</b><span class="row"><button class="ib star" id="st" aria-pressed="${!!e.fav}" aria-label="Star this entry">${ICON(STARI)}</button></span></header><div class="stage"><article class="s read"><h1>${fmt(e.day, { weekday: 'long' })}<i>.</i></h1><p class="k">${fmt(e.day, { day: 'numeric', month: 'long', year: 'numeric' })}, ${new Date(e.ts).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' })}</p>${e.mood != null ? `<div class="rm"><i class="md m${e.mood}"></i><b>${MOODS[e.mood].n}</b><span>${esc((e.feels || []).join(', '))}</span></div>` : ''}${(e.wins || []).length ? `<h2>What I did</h2><ul>${e.wins.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}${e.prompt ? `<h2>${esc(e.prompt)}</h2>` : ''}${e.text ? `<div class="tx">${esc(e.text)}</div>` : ''}${e.ai ? `<section class="ai">${aiHead()}<p>${esc(e.ai).replace(/\n/g, '</p><p>')}</p></section>` : ''}${e.photo ? `<img data-ph="${e.photo}" alt="Photo from this day">` : ''}${e.move ? `<h2>Move for the next day</h2><p>${esc(e.move)}</p>` : ''}${mv.length ? `<h2>Moves made</h2><ul>${mv.map(m => `<li>${esc(m.text)}</li>`).join('')}</ul>` : ''}<div class="row end"><button class="btn q" id="ed">Edit</button><button class="btn t" id="dl">Delete</button></div></article></div></div>`, { cls: 'full', label: 'Journal entry' });
  paintPhotos(L);
  $('#st', L).onclick = ev => { e.fav = !e.fav; save(); ev.currentTarget.setAttribute('aria-pressed', e.fav); tone('tap'); const b = ev.currentTarget.getBoundingClientRect(); e.fav && FX.burst(b.left + 22, b.top + 22, 18, [OR], .4); };
  $('#ed', L).onclick = () => close(() => note({ e }));
  $('#dl', L).onclick = () => close(() => wipeEntry(e));
}
function wipeEntry(e) { S.entries.splice(S.entries.indexOf(e), 1); save(); const row = $(`.swr[data-id="${e.id}"]`), fin = () => { const y = $('#view').scrollTop; render(true); $('#view').scrollTop = y; }; if (row && !RM.matches) { row.style.height = row.offsetHeight + 'px'; void row.offsetHeight; row.classList.add('zap'); setTimeout(fin, 330); } else fin(); const kill = setTimeout(() => e.photo && delPhoto(e.photo), 9000); toast('Entry deleted.', 'Undo', () => { clearTimeout(kill); S.entries.push(e); save(); render(true); }); }

/* ---------- Milestones ---------- */
const mtile = (m, s) => { const got = S.got[m[0]], p = Math.min(1, s[m[3]] / m[4]); return `<button data-a="mile" data-id="${m[0]}" class="mb${got ? ' y' : ''}">${badgeSVG(m, got, p)}<b>${m[1]}</b><span>${got ? new Date(got).toLocaleDateString(loc(), { day: 'numeric', month: 'short' }) : m[4] > 1 ? `${num(Math.min(s[m[3]], m[4]))} of ${num(m[4])}` : 'Not yet'}</span></button>`; };
function allMiles() { const s = stats(), n = ALLM.filter(m => S.got[m[0]]).length; layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Back">${ICON('M15 5l-7 7 7 7')}</button><b class="ttl">Milestones</b><span class="cnt">${n} of ${ALLM.length}</span></header><div class="stage">${MILES.map(g => `<section class="mg"><h2>${g[0]}</h2><div class="bg">${g[1].map(m => mtile(m, s)).join('')}</div></section>`).join('')}</div></div>`, { cls: 'full push', label: 'Milestones' }); }
const UNIT = { walks: ['postcard', 'postcards'], places: ['place', 'places'], checks: ['check-in', 'check-ins'], plays: ['challenge', 'challenges'], sweeps: ['clean sweep', 'clean sweeps'], pts: ['point', 'points'],  days: ['day', 'days'], run: ['day in a run', 'days in a run'], moves: ['move', 'moves'], kinds: ['kind of move', 'kinds of move'], people: ['move towards someone', 'moves towards people'], edges: ['stretch', 'stretches'], words: ['word', 'words'], wins: ['good thing', 'good things'], breaths: ['quiet moment', 'quiet moments'], feels: ['feeling to name', 'feelings to name'] };
const left = (m, s) => { const n = m[4] - s[m[3]], u = UNIT[m[3]]; return n <= 0 ? 'Yours.' : u ? `${num(n)} more ${u[n === 1 ? 0 : 1]} to go.` : { heavy: 'For writing on a heavy day.', back: 'For coming back after a week or more away.', letters: 'Write a letter to future you.', opened: 'Open a letter from past you.', twice: 'Do a move that asks someone twice.', early: 'Make a move before 8am.', quick: 'Average under 300 ms in Beat the thought.', beat: 'Outscore last week.' }[m[3]] || ''; };
function mile(id) { const m = ALLM.find(x => x[0] === id), got = S.got[id], s = stats(); if (got) return celebrate([m], true); sheet(m[1], `<div class="msh">${badgeSVG(m, false, Math.min(1, s[m[3]] / m[4]))}<p>${left(m, s)}</p></div>`); }
function celebrate(list, again) {
  const m = list[0], rest = list.slice(1); if (m.lv != null) return levelUp(m.lv, rest); if (m.grew != null || m.wear) return petNews(m, rest); const sk = skinFor(m);
  const L = layer(`<div class="cel"><canvas></canvas><div class="ct1"><h1>${m[1]}</h1><p>${m[2]}</p>${sk > 0 ? `<button class="un" id="wr"><canvas width="74" height="74"></canvas><span><b>New finish: ${SKINS[sk][0]}</b><em>${S.skin === sk ? 'On' : `Put it on ${esc(pn())}`}</em></span></button>` : ''}</div><div class="act"><button class="btn big" id="cn">${rest.length ? 'Next' : again ? 'Close' : 'Done'}</button><button class="btn t" id="cs">Share</button></div></div>`, { cls: 'full ink', label: 'Milestone: ' + m[1] });
  if (sk > 0) { skinStill($('#wr canvas', L), sk); $('#wr', L).onclick = () => { wear(sk); $('#wr em', L).textContent = 'It’s on'; }; }
  assemble($('.cel > canvas', L), m, BONE); reveal($('h1', L)); if (!again) { tone('mile'); buzz([40, 60, 40, 60, 120]); setTimeout(() => LAY.includes(L) && FX.burst(innerWidth / 2, innerHeight * .34, 120), 1250); }
  $('#cn', L).onclick = () => close(() => rest.length ? celebrate(rest) : again ? 0 : firstRemind()); $('#cs', L).onclick = () => shareMile(m); $('#cn', L).focus({ preventScroll: true });
}
function levelUp(lv, rest) {
  const L = layer(`<div class="cel"><canvas></canvas><div class="ct1"><p class="k">Level ${lv + 1}</p><h1>${LEVELS[lv]}</h1><p>${lv < 3 ? 'The challenges step up a little from here.' : 'You’ve outgrown the last one.'}</p></div><div class="act"><button class="btn big" id="cn">${rest.length ? 'Next' : 'Done'}</button></div></div>`, { cls: 'full ink', label: 'Level up', gone: () => d.kill() }), d = new Dot($('.cel > canvas', L), { r: .25, cy: .62, live: 1, alive: 1, shadow: 'rgba(0,0,0,.5)' });
  d.scale = .3; d.ease = .1; d.scaleTo = 1; d.mood(4); reveal($('h1', L)); tone('mile'); buzz([40, 60, 40, 60, 120]); setTimeout(() => LAY.includes(L) && FX.burst(innerWidth / 2, innerHeight * .34, 130), 420);
  $('#cn', L).onclick = () => close(() => rest.length ? celebrate(rest) : firstRemind()); $('#cn', L).focus({ preventScroll: true });
}
/* It grew, or there's something new in the wardrobe. */
function petNews(m, rest) {
  const w = m.wear && WEAR.find(x => x[0] === m.wear), on = w ? { ...S.pet, [w[2]]: w[0] } : S.pet;
  const L = layer(`<div class="cel"><canvas></canvas><div class="ct1"><p class="k">${w ? 'New in the wardrobe' : esc(pn()) + ' grew'}</p><h1>${m.many ? m.many + ' new things' : w ? w[1] : STAGES[m.grew][1]}</h1><p>${m.many ? 'All yours. Go and try them on.' : w ? (w[3] === 'xmas' ? 'Only comes round in December.' : `${w[5] || 'Yours'}. Done.`) : STAGES[m.grew][3]}</p></div><div class="act"><button class="btn big" id="cn">${m.many ? 'Have a look' : w ? 'Put it on' : rest.length ? 'Next' : 'Done'}</button>${w ? '<button class="btn t" id="cl">Later</button>' : ''}</div></div>`, { cls: 'full ink', label: w ? 'New: ' + w[1] : pn() + ' grew', gone: () => d.kill() }), d = new Dot($('.cel > canvas', L), { r: .23, cy: .62, live: 1, alive: 1, shadow: 'rgba(0,0,0,.5)', wear: on });
  if (!w) { d.scale = .55; d.ease = .05; d.scaleTo = 1; d.mood(4); } else { d.mood(3); setTimeout(() => d.dressed(), 500); } reveal($('h1', L)); tone('mile'); buzz([30, 50, 30, 50, 90]); setTimeout(() => LAY.includes(L) && FX.burst(innerWidth / 2, innerHeight * .4, 90), 420);
  const go = () => close(() => rest.length ? celebrate(rest) : firstRemind()); $('#cn', L).onclick = () => { if (m.many) return close(() => rest.length ? celebrate(rest) : wardrobe()); if (w && S.pet[w[2]] !== w[0]) putOn(w[0]); go(); }; const l = $('#cl', L); if (l) l.onclick = go; $('#cn', L).focus({ preventScroll: true });
}
async function shareMile(m) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); g.fillStyle = INK; g.fillRect(0, 0, 1080, 1350);
  try { await document.fonts.load('100px Anton'); } catch { }
  markArt(m).forEach(p => { g.fillStyle = p[3] ? OR : BONE; g.beginPath(); g.arc(540 + p[0] * 330, 480 + p[1] * 330, p[2] * 330, 0, 7); g.fill(); });
  g.fillStyle = BONE; g.textAlign = 'center'; let f = 150; do { g.font = `${f}px Anton, Impact, sans-serif`; f -= 6; } while (g.measureText(m[1].toUpperCase()).width > 940); g.fillText(m[1].toUpperCase(), 540, 1050);
  g.font = '600 40px Inter, Arial, sans-serif'; g.fillText(m[2].length > 44 ? m[2].split('. ')[0].replace(/\.?$/, '.') : m[2], 540, 1130); g.font = '44px Anton, Impact, sans-serif'; g.fillText('MNTL. DAILY', 540, 1262);
  c.toBlob(b => saveFile(`MNTL Daily ${m[1].replace(/[^\w ]/g, '')}.png`, b, 'image/png', true), 'image/png');
}
async function shareLine(txt) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); g.fillStyle = INK; g.fillRect(0, 0, 1080, 1350); try { await document.fonts.load('100px Anton'); } catch { }
  const d = GL3.off ? null : GL3.draw({ w: 1500, h: 1500, R: 430, t: 3.1, sx: 1, sy: 1, sag: 0, wob: .014, dent: 0, pt: [0, 0], ox: 0, oy: 0, sats: [], skin: S.skin || 0, li: 1 }); if (d) g.drawImage(d, 90, -470, 1500, 1500); else { g.fillStyle = OR; g.beginPath(); g.arc(840, 280, 430, 0, 7); g.fill(); }
  g.fillStyle = BONE; let f = 150, L; const wrap = () => { g.font = `${f}px Anton, Impact, sans-serif`; L = ['']; for (const w of txt.toUpperCase().split(' ')) { const t = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(t).width > 920) L.push(w); else L[L.length - 1] = t; } }; do { wrap(); f -= 6; } while (L.length * f * 1.12 > 560); f += 6;
  L.forEach((l, i) => g.fillText(l, 80, 1180 - (L.length - 1 - i) * f * 1.12)); g.font = '40px Anton, Impact, sans-serif'; g.fillText('MNTL. DAILY', 80, 1280);
  c.toBlob(b => saveFile('MNTL Daily.png', b, 'image/png', true), 'image/png');
}
async function saveFile(name, data, type, share) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  try {
    if (APP) return await APP.save(name, blob, type, share);
    if (window.claude && claude.use) { const d = await claude.use('downloads'); if (d) { await d.save({ filename: name, data: blob }); return true; } }
    const f = new File([blob], name, { type }); if (share && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return true; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); return true;
  } catch (e) { if (e && (e.name === 'AbortError' || e.code === 'declined')) return false; toast('That didn’t save here. Try opening the app in your browser.'); return false; }
}

/* ---------- Progress ---------- */
V.progress = root => {
  newMiles(); const s = stats(), E = S.entries, t = today(), first = [...s.act].sort()[0], w = weekOf(t), wk = Array.from({ length: 7 }, (_, i) => plus(w, i)), now = s.wk[w] || 0, was = s.wk[plus(w, -7)] || 0, mx = Math.max(40, ...wk.map(k => s.pd[k] || 0), ...wk.map(k => s.pd[plus(k, -7)] || 0));
  const dayMood = moodDays(); const A = Object.entries(dayMood), fc = {}; E.forEach(e => (e.feels || []).forEach(f => fc[f] = (fc[f] || 0) + 1)); const top = Object.entries(fc).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const md = new Set(S.moves.map(m => m.day)), yes = A.filter(a => md.has(a[0])).map(a => a[1]), no = A.filter(a => !md.has(a[0])).map(a => a[1]), av = a => a.reduce((x, y) => x + y, 0) / a.length; let tell = ''; if (yes.length > 4 && no.length > 4) { const d = av(yes) - av(no); tell = d > .3 ? 'You’ve tended to rate days higher when you made a move.' : d < -.3 ? 'You’ve been making moves on the harder days. That takes something.' : ''; }
  const close3 = ALLM.filter(m => !S.got[m[0]]).map(m => [m, s[m[3]] / m[4]]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]), got3 = ALLM.filter(m => S.got[m[0]]).sort((a, b) => S.got[b[0]] - S.got[a[0]]).slice(0, 3);
  root.innerHTML = `<div class="pg"><header class="ph"><h1>Progress<i>.</i></h1></header>
  <section class="lvl"><b class="pts" data-n="${s.pts}">${num(s.pts)}</b><span>points</span><div class="bar"><i style="width:${Math.max(2, s.lvP * 100)}%"></i></div><p><b>Level ${s.lv + 1}, ${LEVELS[s.lv]}</b><span>${s.lv < LEVELS.length - 1 ? `${num(s.lvLeft)} to go` : 'Top level'}</span></p></section>
  <section class="sec"><header class="sh"><h2>You vs last week</h2></header><div class="card"><p class="vs">${now > was && was ? `<b>You’re ahead by ${num(now - was)}.</b>` : was ? `<b>${num(was - now + 1)} more to beat last week’s you.</b>` : '<b>This week sets the mark to beat.</b>'}</p><div class="bars" role="img" aria-label="${now} points this week, ${was} last week">${wk.map(k => `<div${k === t ? ' class="now"' : ''}><span><i class="l" style="height:${(s.pd[plus(k, -7)] || 0) / mx * 100}%"></i><i style="height:${(s.pd[k] || 0) / mx * 100}%"></i></span>${fmt(k, { weekday: 'narrow' })}</div>`).join('')}</div><p class="keyl"><span><i class="md m4"></i>This week, ${num(now)}</span><span><i class="md lw"></i>Last week, ${num(was)}</span></p></div></section>
  <dl class="nums"><div><dt>Days shown up</dt><dd data-n="${s.days}">${num(s.days)}</dd></div><div><dt>Day run</dt><dd data-n="${s.now}">${num(s.now)}</dd></div><div><dt>Challenges won</dt><dd data-n="${s.plays}">${num(s.plays)}</dd></div><div><dt>Habits kept</dt><dd data-n="${s.hab}">${num(s.hab)}</dd></div></dl><p class="fine">Your run allows two rest days a week.</p>
  ${goalCard()}
  <section class="sec"><header class="sh"><h2>Milestones</h2><button data-a="miles">See all</button></header><div class="ms">${got3.concat(close3).map(m => mtile(m, s)).join('')}</div></section>
  <section class="sec"><header class="sh"><h2>Mood</h2><span>Last 30 days</span></header><div class="card">${A.filter(a => gap(a[0], t) < 30).length > 1 ? `<div id="trend"></div>${tell ? `<p class="mu">${tell}</p>` : ''}` : '<p class="mu">Log how you are on two days and your mood starts drawing itself here.</p>'}${top.length ? `<div class="fb">${top.map(f => `<div><span>${f[0]}</span><i style="width:${f[1] / top[0][1] * 100}%"></i><b>${f[1]}</b></div>`).join('')}</div>` : ''}</div></section>
  <section class="sec"><header class="sh"><h2>What lifts you</h2></header>${liftCard()}</section>
  <section class="sec"><header class="sh"><h2>Your year</h2>${first ? `<span>Since ${fmt(first, { day: 'numeric', month: 'short' })}</span>` : ''}</header><div class="card"><div class="wall">${wall(first, s, dayMood)}</div><p class="keyl">${MOODS.map((m, i) => `<span><i class="md m${i}"></i>${m.n}</span>`).join('')}</p></div></section></div>${foot()}`;
  if (root.classList.contains('enter')) { countUp(root); reveal($('.ph h1', root)); }
  requestAnimationFrame(() => trend(dayMood, t)); const W = $('.wall svg'); if (W) W.onclick = e => { const k = e.target.dataset && e.target.dataset.k, en = k && E.find(x => x.day === k); if (en) openEntry(en.id); };
};

/* ---------- What you're here for ---------- */
function goalCard() {
  if (!S.goals.length) return `<section class="sec"><button class="nc" data-a="goals"><span><b>What are you here for?</b><small>Pick up to three. The app shapes itself around them.</small></span>${CHEV}</button></section>`;
  return `<section class="sec"><header class="sh"><h2>What you’re here for</h2><button data-a="goals">Change</button></header><div class="grp">${S.goals.map(id => { const g = GOALS.find(x => x[0] === id); if (!g) return ''; const R = S.gl.filter(x => x.g === id).slice(-8), K = g[3], n = S.moves.filter(m => K.includes(m.kind) && gap(m.day, today()) < 30).length; return `<div class="gr1 gl1"><i class="gi">${ICON(g[2])}</i><span><b>${g[1]}</b><small>${n ? `${n1(n, 'move')} towards it this month` : 'First move’s waiting'}</small></span><span class="gsp" role="img" aria-label="${R.length ? 'Closer: ' + R.map(x => x.v).join(', ') + ' out of 5' : 'No check-ins yet'}">${Array.from({ length: 8 }, (_, i) => R[i - (8 - R.length)]).map(x => `<i style="height:${x ? x.v * 20 : 12}%"${x ? ' class="on"' : ''}></i>`).join('')}</span></div>`; }).join('')}</div>${S.why ? `<p class="why"><small>You said you wanted</small>${esc(S.why)}</p>` : ''}</section>`;
}
const forYou = () => { const N = { ownmove: ['Stop putting it off', GI.reflex], breathtool: ['Breathe', GI.breath], jartool: ['Good things', GI.good], focustool: ['Focus', GI.hold], decktool: ['Pick a move', GI.move], letterstool: ['Letters', 'M4 6h16v12H4zM4 7l8 6 8-6'], newhabit: ['New habit', 'M12 5v14M5 12h14'], 's-note': ['Write it down', GI.sprint], help: ['Talk to someone', 'M5 5h14v10H10l-5 4z'] }, A = [...new Set(S.goals.flatMap(g => (GOALS.find(x => x[0] === g) || [, , , , , , []])[6]))].slice(0, 4); return A.length ? `<div class="fl fy"><span>For you</span>${A.map(a => `<button class="chip" data-a="${a === 's-note' ? 'notenow' : a}">${ICON(N[a][1])}${N[a][0]}</button>`).join('')}</div>` : ''; };
const goalGrid = () => `<div class="gg">${GOALS.map(g => `<button data-g="${g[0]}" aria-pressed="${S.goals.includes(g[0])}"><i class="gi">${ICON(g[2])}</i><b>${g[1]}</b></button>`).join('')}</div>`;
function wireGoals(root, on) { $$('.gg button', root).forEach(b => b.onclick = () => { const id = b.dataset.g, has = S.goals.includes(id); if (!has && S.goals.length > 2) { b.classList.remove('nod'); void b.offsetWidth; b.classList.add('nod'); buzz([20, 40, 20]); return toast('Three’s the most. Swap one out.'); } S.goals = has ? S.goals.filter(x => x !== id) : [...S.goals, id]; save(); b.setAttribute('aria-pressed', !has); tone(has ? 'tap' : 'pop'); buzz(has ? 5 : 12); on && on(!has, b); }); }
function goalPick(then) { const L = sheet('What are you here for?', `<p>Pick up to three. Your challenges, questions and habit ideas follow.</p>${goalGrid()}<button class="btn big" data-a="close">Done</button>`, { gone: () => { S.set = null; save(); then && then(); } }); wireGoals(L); }

/* ---------- Toolkit ---------- */
V.toolkit = root => {
  const e = edgeNow(), T = (a, ic, t, s) => `<button class="tl" data-a="${a}"><i class="gi">${ICON(ic)}</i><b>${t}</b><small>${s}</small></button>`, g = goodThings().length, lt = S.letters.filter(l => !l.read && l.open <= today()).length;
  root.innerHTML = `<div class="pg"><header class="ph"><h1>Toolkit<i>.</i></h1></header>
  <section class="card bos${e.done ? ' did' : ''}"><p class="k">This week’s stretch<em>${e.done ? 'Done' : '+100'}</em></p><h2>${esc(EDGES[e.i][0])}</h2>${e.done ? '' : `<p>${esc(EDGES[e.i][1])}</p><div class="row"><button class="btn sm" data-a="edgedone">I did it</button><button class="btn t sm" data-a="edgeswap">Different one</button></div>`}</section>
  ${forYou()}<div class="tls">${T('breathtool', GI.breath, 'Breathe', 'Three patterns')}${T('focustool', GI.hold, 'Focus', 'One thing, timed')}${T('decktool', 'M7 4h10v14H7zM4 7v14h10', 'Pick a move', 'A stack of small ones')}${T('ownmove', GI.reflex, 'Stop putting it off', 'Five seconds, go')}${T('jartool', GI.good, 'Good things', g ? n1(g, 'saved', 'saved') : 'For hard days')}${T('letterstool', 'M4 6h16v12H4zM4 7l8 6 8-6', 'Letters', lt ? 'One’s ready to open' : 'To future you')}${T('recap', 'M4 5h16v14H4zM10 9l5 3-5 3z', 'Your week', 'Played back')}${T('album', 'M4 5h16v14H4zM4 15l5-5 5 5 3-3 3 3M16 8h.01', 'Postcards', cardsHad().length ? `${cardsHad().length} of ${DECK.length}` : 'From every walk')}${T('ward', HANGER, 'Wardrobe', n1(WEAR.filter(owns).length, 'thing') + ' to wear')}${T('keep', 'M12 9a5 5 0 1 0 .01 0M5 21c2-3 12-3 14 0M12 2v3', 'Keep it up', S.pet.best ? 'Best ' + S.pet.best : 'Head the ball')}</div>
  <button class="nc hp" data-a="help"><span><b>Need to talk to someone?</b><small>Real people, free, right now${country() !== 'XX' ? `, in ${country() === 'US' ? 'the United States' : country() === 'GB' ? 'the UK' : HELP[country()].n}` : ''}</small></span>${CHEV}</button></div>`;
  if (root.classList.contains('enter')) reveal($('.ph h1', root));
};
function wall(first, s, mood) {
  const t = today(), base = first ? (gap(first, t) >= 365 ? plus(t, -364) : first) : t; let o = '';
  for (let i = 0; i < 365; i++) { const k = plus(base, i), r = Math.sqrt((i + .5) / 365) * .95, a = i * GA, x = Math.cos(a) * r, y = Math.sin(a) * r, on = s.act.has(k), past = k < t && first; o += `<circle cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${on ? .041 : past ? .018 : .012}" class="${on ? 'm' + (mood[k] ?? 'v') : past ? 'rest' : 'no'}${k === t ? ' now' : ''}"${on ? ` data-k="${k}"` : ''}/>`; }
  return `<svg viewBox="-1.02 -1.02 2.04 2.04" role="img" aria-label="${n1(s.days, 'day')} filled in">${o}</svg>`;
}
function trend(mood, t) {
  const box = $('#trend'); if (!box) return; const w = box.clientWidth, h = 170, P = []; for (let i = 0; i < 30; i++) { const k = plus(t, i - 29); if (mood[k] != null) P.push([34 + (w - 46) * i / 29, 16 + (4 - mood[k]) * 32, mood[k], k]); }
  let d = ''; P.forEach((p, i) => { if (!i) return d = `M${p[0]} ${p[1]}`; const q = P[i - 1], m = (p[0] + q[0]) / 2; d += `C${m} ${q[1]} ${m} ${p[1]} ${p[0]} ${p[1]}`; });
  box.innerHTML = `<svg width="${w}" height="${h + 14}" role="img" aria-label="Mood over the last 30 days">${[0, 4].map(i => `<line x1="34" x2="${w}" y1="${16 + (4 - i) * 32}" y2="${16 + (4 - i) * 32}" class="gr"/>`).join('')}<text x="0" y="20">High</text><text x="0" y="148">Low</text><path d="${d}" class="tr" pathLength="1"/>${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6" class="m${p[2]}"><title>${fmt(p[3], { day: 'numeric', month: 'short' })}: ${MOODS[p[2]].n}</title></circle>`).join('')}<text x="34" y="${h + 10}">${fmt(plus(t, -29), { day: 'numeric', month: 'short' })}</text><text x="${w}" y="${h + 10}" text-anchor="end">Today</text></svg>`;
}
function newLetter() {
  const t = today(), O = [[7, 'In a week'], [30, 'In a month'], [90, 'In three months'], [365, 'In a year']]; let n = 30;
  const L = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close">${X}</button><b class="ttl">Dear me</b><button class="skip strong" id="ls">Seal it</button></header><div class="stage"><div class="s wr"><h1>What should you know by then?</h1><fieldset class="chips"><legend>Open it</legend>${O.map(o => `<button class="chip" data-n="${o[0]}" aria-pressed="${o[0] === n}">${o[1]}</button>`).join('')}</fieldset><textarea id="lt" placeholder="Right now I’m working on… I hope by the time you read this…" aria-label="Your letter"></textarea></div></div></div>`, { cls: 'full', label: 'Write a letter' });
  $$('.chip', L).forEach(c => c.onclick = () => { n = +c.dataset.n; $$('.chip', L).forEach(x => x.setAttribute('aria-pressed', x === c)); tone('tap'); });
  $('#ls', L).onclick = () => { const x = $('#lt', L).value.trim(); if (!x) return toast('Write a line or two first.'); const care = CARE.test(x); S.letters.push({ id: uid(), ts: Date.now(), open: plus(t, n), text: x }); save(); if (care) { $('.stage', L).innerHTML = careHTML(); $('#ls', L).hidden = true; return; } tone('done'); close(() => { toast(`Sealed until ${fmt(plus(t, n), { day: 'numeric', month: 'long' })}.`); praise(); }); };
}
function readLetter(id) { const l = S.letters.find(x => x.id === id); if (!l || l.open > today()) return; const was = l.read; l.read = 1; save(); layer(`<div class="flow"><header><button class="ib" id="lx" aria-label="Close">${X}</button></header><div class="stage"><article class="s read"><h1>Dear me<i>.</i></h1><p class="k">Written ${fmt(dayOf(l.ts), { day: 'numeric', month: 'long', year: 'numeric' })}</p><div class="tx">${esc(l.text)}</div></article></div></div>`, { cls: 'full', label: 'A letter from you' }); $('#lx').onclick = () => close(() => praise()); if (!was) { tone('mile'); setTimeout(() => FX.burst(innerWidth / 2, 160, 60), 300); } }

/* The last seven days, as a story you tap through. */
function recap() {
  const t = today(), K = Array.from({ length: 7 }, (_, i) => plus(t, i - 6)), s = stats(), E = S.entries.filter(e => K.includes(e.day)), safe = E.filter(e => !e.care), M = S.moves.filter(m => K.includes(m.day)), act = K.filter(k => s.act.has(k));
  const f = {}; E.forEach(e => (e.feels || []).forEach(x => f[x] = (f[x] || 0) + 1)); const tf = Object.entries(f).sort((a, b) => b[1] - a[1])[0], W = safe.flatMap(e => e.wins || []).slice(-6), mm = {}; Object.assign(mm, moodDays());
  if (!act.length) return toast('Nothing in the last seven days yet. Start with today.');
  const P = [
    `<h1>${n1(act.length, 'day')}<i>.</i></h1><div class="rw">${K.map(k => `<span class="${s.act.has(k) ? 'on' : ''}"><i class="md ${s.act.has(k) ? 'm' + (mm[k] ?? 4) : 'rest'}"></i>${fmt(k, { weekday: 'short' })}</span>`).join('')}</div><p>${act.length > 5 ? 'Nearly every day, you stopped and noticed.' : act.length > 2 ? 'You kept coming back to yourself.' : 'You turned up. That’s where it starts.'}</p>`,
    S.plays.some(p => K.includes(p.day)) && `<h1>${num(K.reduce((n, k) => n + (s.pd[k] || 0), 0))}<i>.</i></h1><p>Points this week. ${n1(S.plays.filter(p => K.includes(p.day) && p.slot !== 'sweep').length, 'challenge')} beaten${S.plays.some(p => K.includes(p.day) && p.slot === 'sweep') ? `, ${n1(S.plays.filter(p => K.includes(p.day) && p.slot === 'sweep').length, 'clean sweep')}` : ''}.</p>`,
    M.length && `<h1>${n1(M.length, 'move')}<i>.</i></h1><ul>${M.slice(-5).map(m => `<li>${esc(m.text)}</li>`).join('')}</ul><p>Before the doubt could finish its sentence.</p>`,
    tf && `<h1>${tf[0]}<i>.</i></h1><p>The feeling you named most this week${tf[1] > 1 ? `, ${tf[1]} times` : ''}. Naming it is a skill. You’re getting good at it.</p>`,
    W.length && `<h1>You did this<i>.</i></h1><ul>${W.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`,
    aiOn() && E.length > 1 && `<div class="wkai"><h1>This week<i>.</i></h1><p class="think"><i></i><i></i><i></i></p></div>`,
    `<h1>Go again<i>.</i></h1><p>${esc(pick(LINES, t + 'rc'))}</p><button class="btn big inkb" data-a="close">Done</button>`
  ].filter(Boolean); let i = 0;
  S.recap = weekOf(plus(t, -1)); save();
  const L = layer(`<div class="rec"><ol class="pips">${P.map(() => '<li></li>').join('')}</ol><button class="ib" data-a="close" aria-label="Close">${X}</button><button class="tap l" aria-label="Back"></button><button class="tap r" aria-label="Next"></button><div class="rs" aria-live="polite"></div></div>`, { cls: 'full hot', at: [innerWidth / 2, innerHeight / 2], label: 'Your week' });
  let wk = null; const fillWk = () => { const b = $('.wkai', L); if (!b || !wk) return; b.innerHTML = wk.note ? `<small class="by"><i class="spark"></i>AI reply</small><h1>${esc(wk.title || 'This week')}<i>.</i></h1><p class="ty">${typed(wk.note)}</p>${wk.next ? `<p class="nxw">Next week: ${esc(wk.next)}</p>` : ''}` : `<h1>This week<i>.</i></h1><p>${esc(pick(LINES, t + 'wk'))}</p>`; };
  if (aiOn() && E.length > 1) askAI('week', { days: safe.map(e => ({ day: dname(e.day), mood: e.mood != null ? MOODS[e.mood].n : '', feelings: e.feels, did: e.wins, wrote: String(e.text || '').slice(0, 260) })), moves: M.map(m => m.text).slice(-8), here_for: goalsFor() }).then(r => { wk = r && !r.care ? r : {}; if (L.isConnected) fillWk(); });
  const go = n => { i = Math.max(0, Math.min(P.length - 1, i + n)); L.style.setProperty('--sd', n < 0 ? -1 : 1); $('.rs', L).innerHTML = `<div class="s">${P[i]}</div>`; reveal($('.rs h1', L)); fillWk(); buzz(8); $$('.pips li', L).forEach((p, j) => p.className = j <= i ? 'on' : ''); tone('step'); if (i === P.length - 1) setTimeout(() => FX.burst(innerWidth / 2, innerHeight * .4, 90, [INK, BONE]), 200); };
  $('.tap.l', L).onclick = () => go(-1); $('.tap.r', L).onclick = () => go(1); L.onkeydown = e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }; go(0);
}

/* ---------- Reminders ---------- */
const pinWidget = () => { S.wtip = 1; save(); if (!APP.pin()) return sheet('Add it yourself', `<ol class="how"><li>Hold down on an empty bit of your home screen.</li><li>Tap <b>Widgets</b>.</li><li>Find <b>MNTL. Daily</b> and drag ${esc(pn())} out.</li></ol>`); setTimeout(() => { widgetLater(); render(true); }, 4000); };
const standalone = () => !!APP || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
const noteState = () => APP ? APP.perm() : Notification.permission;
const canNote = () => !!APP || HOSTED && 'Notification' in window && 'serviceWorker' in navigator;
let SW = null, timers = [], askInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); askInstall = e; });
function active() { try { navigator.clearAppBadge && navigator.clearAppBadge(); } catch { } syncRem(); }
async function syncRem() {
  timers.forEach(clearTimeout); timers = [];
  const t = today(), pack = { ...S.rem, active: Math.max(0, ...S.moves.map(m => m.ts), ...S.plays.map(p => p.ts)), wrote: Math.max(0, ...S.entries.map(e => e.ts)), am_: NUDGE_AM, pm_: NUDGE_PM };
  if (APP) return APP.rem(pack);
  try { await db('kv', s => s.put(pack, 'rem'), 'readwrite'); } catch { }
  if (!canNote() || Notification.permission !== 'granted') return;
  try { if (SW && 'periodicSync' in SW) { if (S.rem.amOn || S.rem.pmOn) await SW.periodicSync.register('mntl-remind', { minInterval: 3 * 36e5 }); else await SW.periodicSync.unregister('mntl-remind'); } } catch { }
  /* While the app is open or in the background, it can be right on time by itself. */
  for (const k of ['am', 'pm']) { if (!S.rem[k + 'On']) continue; const [h, m] = S.rem[k].split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0); if (d <= Date.now()) d.setDate(d.getDate() + 1); timers.push(setTimeout(() => { SW && SW.active && SW.active.postMessage('check'); setTimeout(syncRem, 5000); }, d - Date.now() + 500)); }
}
async function allow() { if (!canNote()) return 'none'; let p = noteState(); if (p === 'default') p = APP ? await APP.ask() : await Notification.requestPermission(); syncRem(); return p; }
function ics() {
  const d = new Date(), u = location.origin + location.pathname, st = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`, day = ymd(d).replace(/-/g, '');
  const ev = (k, name) => ['BEGIN:VEVENT', `UID:mntl-daily-${k}@staymntl.com`, `DTSTAMP:${st}`, `DTSTART:${day}T${S.rem[k].replace(':', '')}00`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', `SUMMARY:${name}`, `URL:${u}`, `DESCRIPTION:${u}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${name}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MNTL//Daily//EN', ...(S.rem.amOn ? ev('am', 'Move now. Think later.') : []), ...(S.rem.pmOn ? ev('pm', 'Put the full stop on your day') : []), 'END:VCALENDAR'].join('\r\n');
}
const gcal = k => { const d = ymd(new Date()).replace(/-/g, ''), [h, m] = S.rem[k].split(':').map(Number), e = new Date(2000, 0, 1, h, m + 5), z = Intl.DateTimeFormat().resolvedOptions().timeZone; return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: k === 'am' ? 'Move now. Think later.' : 'Put the full stop on your day', dates: `${d}T${pad(h)}${pad(m)}00/${d}T${pad(e.getHours())}${pad(e.getMinutes())}00`, recur: 'RRULE:FREQ=DAILY', ctz: z, details: location.origin + location.pathname }); };
const remForm = () => `<div class="grp">${[['am', 'Morning', 'Your three new challenges'], ['pm', 'Evening', 'Take a moment to reflect']].map(r => `<div class="gr1 rem"><label class="sw" for="r${r[0]}"><span><b>${r[1]}</b><small>${r[2]}</small></span><input type="time" id="t${r[0]}" value="${S.rem[r[0]]}" aria-label="${r[1]} time"${S.rem[r[0] + 'On'] ? '' : ' hidden'}><input type="checkbox" id="r${r[0]}" ${S.rem[r[0] + 'On'] ? 'checked' : ''}><i></i></label></div>`).join('')}</div><div id="rhow"></div>`;
function wireRem(root) {
  const how = () => {
    const b = $('#rhow', root); if (!b) return; const on = S.rem.amOn || S.rem.pmOn; if (!on) return b.innerHTML = ''; const p = canNote() ? noteState() : 'none';
    b.innerHTML = `${p === 'granted' ? `<p class="ok">Notifications are on.</p><button class="btn q sm" id="rt">Send me a test</button>` : p === 'denied' && APP ? '<p>Notifications are blocked for this app.</p><button class="btn q sm" id="rs1">Open phone settings</button>' : p === 'denied' ? '<p>Notifications are blocked for this app. Turn them on in your phone or browser settings, or use your calendar below.</p>' : p === 'default' ? '<button class="btn" id="ra">Allow notifications</button>' : iOS && HOSTED && !standalone() ? '<p>On iPhone, add the app to your Home Screen first, then open it from there to allow notifications.</p>' : ''}
    ${APP ? '' : `<div class="calr"><p><b>Never miss one.</b> ${droid ? 'Phones sometimes hold back web app notifications to save battery.' : iOS ? 'iPhones only let web apps nudge you while they’re open.' : 'Browsers only nudge you while they’re running.'} Your calendar will always go off on time, so add them there too.</p><div class="row">${droid ? '' : '<button class="btn q sm" id="ri">Add to calendar</button>'}${S.rem.amOn ? `<a class="btn q sm" target="_blank" rel="noopener" href="${esc(gcal('am'))}">Google Calendar, morning</a>` : ''}${S.rem.pmOn ? `<a class="btn q sm" target="_blank" rel="noopener" href="${esc(gcal('pm'))}">Google Calendar, evening</a>` : ''}</div></div>`}`;
    const a = $('#ra', b), x = $('#rt', b), c = $('#ri', b); if (a) a.onclick = async () => { await allow(); how(); }; const y = $('#rs1', b); if (y) y.onclick = () => APP.settings(); if (x) x.onclick = async () => { if (APP) return APP.note('MNTL. Daily', pick(NUDGE_PM, uid())); try { await SW.showNotification('MNTL. Daily', { body: pick(NUDGE_PM, uid()), icon: 'icon-192.png', badge: 'badge.png', tag: 'test' }); } catch { toast('This browser wouldn’t send it. The calendar option will work.'); } }; if (c) c.onclick = () => saveFile('MNTL Daily reminders.ics', ics(), 'text/calendar', iOS);
  };
  ['am', 'pm'].forEach(k => { $('#r' + k, root).onchange = async e => { S.rem[k + 'On'] = e.target.checked; $('#t' + k, root).hidden = !e.target.checked; save(); tone('tap'); if (e.target.checked && canNote() && noteState() === 'default') await allow(); else syncRem(); how(); }; $('#t' + k, root).onchange = e => { if (e.target.value) { S.rem[k] = e.target.value; save(); syncRem(); how(); } }; }); how();
}
function firstRemind() { if (S.askedRem || S.rem.amOn || S.rem.pmOn) return; S.askedRem = 1; save(); const L = sheet('Want a reminder?', `${remForm()}<button class="btn big" data-a="close">Done</button>`); wireRem(L); }
function installHelp() {
  S.tip = 1; save(); if (askInstall) { askInstall.prompt(); askInstall = null; return; }
  sheet('Put it on your home screen', iOS ? `<ol class="how"><li>Open this page in Safari.</li><li>Tap the Share button (the square with the arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Open MNTL. Daily from your home screen from then on.</li></ol><p>Already written something? Back up first in Settings, then restore inside the installed app. iPhones keep the two separate.</p>` : `<ol class="how"><li>Open your browser’s menu (three dots).</li><li>Tap <b>Install app</b> or <b>Add to home screen</b>.</li><li>Open MNTL. Daily from there. Your journal comes with you.</li></ol>`);
}

/* ---------- Settings, backup, lock ---------- */
function settings() {
  const sw = (id, v, x, b) => `<label class="gr1 sw"><span><b>${x}</b>${b ? `<small>${b}</small>` : ''}</span><input type="checkbox" id="${id}" ${v ? 'checked' : ''}><i></i></label>`, go = (id, t, act) => `<button class="gr1" ${act ? `data-a="${act}"` : `id="${id}"`}><span><b>${t}</b></span>${CHEV}</button>`, TH = [['auto', 'Auto'], ['dark', 'Ink'], ['light', 'Bone']], G = guess();
  const L = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Back">${ICON('M15 5l-7 7 7 7')}</button><b class="ttl">Settings</b><span></span></header><div class="stage setp">
  <h3>Reminders</h3>${remForm()}
  <h3>You</h3><div class="grp"><label class="gr1"><span>Name</span><input id="sn" maxlength="24" value="${esc(S.name)}" placeholder="Your name" autocomplete="given-name"></label><button class="gr1" id="sgo"><span>Here for</span><em class="val">${S.goals.length ? esc(goalsFor().join(', ')) : 'Pick up to three'}</em>${CHEV}</button><div class="gr1"><span>Reflection</span><div class="seg sm" id="spc" style="--k:2;--i:${S.pace - 1}"><button data-v="1" aria-pressed="${S.pace === 1}">Quick</button><button data-v="2" aria-pressed="${S.pace === 2}">Full</button></div></div><label class="gr1"><span>Country</span><select id="sc"><option value="">Automatic (${HELP[G].n})</option>${Object.entries(HELP).map(h => `<option value="${h[0]}"${S.cMan === h[0] ? ' selected' : ''}>${h[1].n}</option>`).join('')}</select></label></div><p class="fine">Country comes from your phone’s time zone, never your location. It sets your help lines, dates and special days.</p>
  <h3>Look and feel</h3><div class="seg" id="sth" style="--k:3;--i:${TH.findIndex(x => x[0] === S.theme)}">${TH.map(o => `<button data-v="${o[0]}" aria-pressed="${S.theme === o[0]}">${o[1]}</button>`).join('')}</div><div class="grp">${sw('ssd', S.sound, 'Sounds')}${sw('shp', S.haptic, 'Haptics', iOS ? 'Light taps, on newer iPhones' : '')}${sw('slk', !!S.lock, 'Screen lock', '4-digit code')}</div>
  ${AIP ? `<h3>AI</h3><div class="grp">${sw('sai', S.ai === 1, 'AI replies', 'Short notes back on what you write')}</div><p class="fine">Off unless you turn it on. When it’s on, what you write in a reflection is sent to Claude, an AI made by Anthropic. Anything that sounds unsafe is never sent.</p>` : ''}
  ${APP && APP.pin ? `<h3>Home screen</h3><div class="grp"><button class="gr1" id="wpin"><span><b>${esc(pn())} on your home screen</b><small>${APP.widgets() ? 'It’s there. Add another' : 'One tap to say how you are'}</small></span>${CHEV}</button></div><p class="fine">Hold the app icon for shortcuts too.</p>` : ''}
  <h3>Your data</h3><div class="grp">${APP && APP.folder ? `<button class="gr1" id="abk"><span><b>Automatic backup</b><small>${APP.folder() ? 'To ' + esc(APP.folder()) : 'Pick a folder once'}</small></span>${CHEV}</button>` : ''}${go('bk', 'Back up everything')}<label class="gr1"><span><b>Restore a backup</b></span>${CHEV}<input type="file" id="rs" accept=".json,application/json" class="vh"></label>${go('tx1', 'Save journal as text')}</div><p class="fine">${autoOn() ? 'Your entries are saved on this device and in the folder you picked. MNTL. can’t see them.' : 'Your entries are saved on this device only, and MNTL. can’t see them.'}${AIP ? ' The one exception is AI replies, if you turn them on.' : ''} ${autoOn() ? keptAt() : 'If you lose the device it’s gone, so back up now and then. '}${autoOn() ? '' : S.saved ? 'Last backup ' + new Date(S.saved).toLocaleDateString(loc(), { day: 'numeric', month: 'long' }) + '.' : 'No backup yet.'}</p>
  <h3>More</h3><div class="grp">${HOSTED && !standalone() ? go('', 'Add to home screen', 'install') : ''}${go('', 'Find help', 'help')}<button class="gr1 bad" id="er"><span><b>Erase everything</b></span></button></div><p class="fine">MNTL. Daily is a journal, not a health service, and it can’t reply in a crisis.</p>
  </div></div>`, { cls: 'full push', label: 'Settings' });
  wireRem(L);
  $('#sn', L).oninput = e => { S.name = e.target.value.trim(); save(); }; $('#sgo', L).onclick = () => goalPick(() => { $('#sgo .val', L).textContent = goalsFor().join(', ') || 'Pick up to three'; }); $('#spc', L).onclick = e => { const v = +e.target.dataset.v; if (!v) return; S.pace = v; S.draft = null; save(); segSet($('#spc', L), e.target); }; $('#sc', L).onchange = e => { S.cMan = e.target.value; save(); };
  $('#sth', L).onclick = e => { const v = e.target.dataset.v; if (!v) return; S.theme = v; save(); segSet($('#sth', L), e.target); theme(); };
  $('#ssd', L).onchange = e => { S.sound = e.target.checked; save(); tone('step'); }; { const h = $('#shp', L); if (h) h.onchange = e => { S.haptic = e.target.checked; save(); buzz(30); }; }
  { const x = $('#sai', L); if (x) x.onchange = e => { if (e.target.checked) { e.target.checked = false; aiConsent(() => { e.target.checked = true; }); } else { S.ai = 0; save(); } }; }
  $('#slk', L).onchange = e => { if (e.target.checked) { pin('Pick a 4-digit code', async v => { S.lock = { h: await sha(v) }; save(); close(() => toast('Lock is on.')); return true; }, () => { if (!S.lock) e.target.checked = false; }); } else { S.lock = null; save(); } };
  { const x = $('#abk', L), y = $('#wpin', L); if (x) x.onclick = () => autoSheet(() => { const f = APP.folder(); $('small', x).textContent = f ? 'To ' + f : 'Pick a folder once'; }); if (y) y.onclick = pinWidget; }
  $('#bk', L).onclick = backup; $('#rs', L).onchange = e => restore(e.target.files[0]);
  $('#tx1', L).onclick = () => saveFile('MNTL Daily journal.txt', [...S.entries].sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.ts - b.ts).map(e => [fmt(e.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), e.mood != null ? `${MOODS[e.mood].n}${(e.feels || []).length ? ': ' + e.feels.join(', ') : ''}` : '', ...(e.wins || []).map(w => '- ' + w), e.prompt || '', e.text || '', e.move ? 'Next move: ' + e.move : ''].filter(Boolean).join('\n')).join('\n\n----------\n\n') || 'Nothing written yet.', 'text/plain');
  $('#er', L).onclick = () => { const s = sheet('Erase everything?', `<p>${n1(S.entries.length, 'entry', 'entries')}, ${n1(S.moves.length, 'move')} and every photo will be deleted from this device. This can’t be undone.</p><div class="row"><button class="btn bad" id="ey">Yes, erase it all</button><button class="btn q" data-a="close">Keep it</button></div>`); $('#ey', s).onclick = async () => { try { await db('photos', x => x.clear(), 'readwrite'); } catch { } S = FRESH(); save(); try { ['-dev', '-slot', '-kept', '-dirty'].forEach(k => localStorage.removeItem(KEY + k)); if (APP && APP.forget) APP.forget(); } catch { } syncRem(); location.hash = '#today'; location.reload(); }; };
}
const add2 = A => (Array.isArray(A) ? A : []).forEach(x => { if (x && GOALS.some(g => g[0] === x.g) && /^\d{4}-\d\d-\d\d$/.test(x.day) && !S.gl.some(y => y.g === x.g && y.day === x.day)) S.gl.push({ g: x.g, day: x.day, v: Math.max(1, Math.min(5, +x.v || 1)) }); });
function restoreMore(o, str, isDay) {
  const id = v => str(v).replace(/\W/g, '') || uid(), add = (k, f) => { const have = new Set(S[k].map(x => x.id)); (Array.isArray(o[k]) ? o[k] : []).filter(Boolean).map(f).filter(Boolean).forEach(x => { if (!have.has(x.id)) { S[k].push(x); have.add(x.id); } }); };
  add('plays', p => isDay(p.day) && { id: id(p.id), ts: +p.ts || 0, day: p.day, slot: p.slot === 'sweep' ? 'sweep' : +p.slot || 0, g: str(p.g), t: str(p.t), pts: Math.max(0, Math.min(200, +p.pts || 0)), tries: +p.tries || 1 }); add('sess', p => isDay(p.day) && { id: id(p.id), ts: +p.ts || 0, day: p.day, min: Math.max(0, Math.min(120, +p.min || 0)), what: str(p.what) });
  add('habits', h => isDay(h.from) && Array.isArray(h.days) && { id: id(h.id), name: str(h.name).slice(0, 40), days: h.days.filter(d => d >= 0 && d < 7).map(Number), goal: Math.max(1, Math.min(12, +h.goal || 1)), from: h.from });
  for (const k in o.hlog || {}) if (isDay(k)) for (const h of S.habits) { const n = +(o.hlog[k] || {})[h.id] || 0; if (n) (S.hlog[k] ||= {})[h.id] = Math.max(n, (S.hlog[k] || {})[h.id] || 0); } for (const k in o.bday || {}) if (isDay(k)) S.bday[k] = Math.max(S.bday[k] || 0, +o.bday[k] || 0);
  add('checks', c => isDay(c.day) && [0, 1, 2, 3, 4].includes(c.m) && { id: id(c.id), ts: +c.ts || 0, day: c.day, m: c.m }); { const W = o.world || {}; (Array.isArray(W.cards) ? W.cards : []).forEach(c => { if (c && CARDS[c.p] && [0, 1, 2].includes(c.k) && isDay(c.day) && !S.world.cards.some(x => x.p === c.p && x.k === c.k)) S.world.cards.push({ p: c.p, k: c.k, day: c.day, ts: +c.ts || 0, dots: +c.dots || 0 }); }); if (!S.world.set && (W.home === '-' || CARDS[W.home])) { S.world.home = W.home; S.world.set = +W.set || 0; } }
  if (o.best && +o.best.reflex) S.best.reflex = Math.min(S.best.reflex || 9999, +o.best.reflex); S.lvSeen = Math.max(S.lvSeen, +o.lvSeen || 0);
}
const toURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function packUp() { const photos = {}; for (const e of S.entries) if (e.photo) try { const b = await getPhoto(e.photo); if (b) photos[e.photo] = await toURL(b); } catch { } return JSON.stringify({ app: KEY, v: 1, state: { ...S, lock: null, draft: null }, photos }); }
async function backup() { const ok = await saveFile(`MNTL Daily backup ${ymd(new Date())}.json`, await packUp(), 'application/json', iOS); if (ok) { S.saved = Date.now(); save(); toast('Backed up. Keep that file somewhere safe.'); } }
async function restore(f) {
  if (!f) return; try {
    const o = JSON.parse(await f.text()); if (o.app !== KEY || !Array.isArray(o.state.entries)) throw 0; const isDay = k => /^\d{4}-\d\d-\d\d$/.test(k), str = v => typeof v === 'string' ? v : '', clean = { entries: e => ({ id: str(e.id).replace(/\W/g, '') || uid(), ts: +e.ts || +D(e.day), day: e.day, type: e.type === 'reflect' ? 'reflect' : 'note', mood: [0, 1, 2, 3, 4].includes(e.mood) ? e.mood : null, feels: (e.feels || []).filter(x => FEELS.includes(x)), wins: (e.wins || []).map(str), prompt: str(e.prompt), text: str(e.text), move: str(e.move), photo: str(e.photo).replace(/\W/g, '') || null, ...(e.ai ? { ai: str(e.ai) } : {}), ...(e.fav ? { fav: true } : {}), ...(e.care ? { care: 1 } : {}) }), moves: m => ({ id: str(m.id).replace(/\W/g, '') || uid(), ts: +m.ts || +D(m.day), day: m.day, text: str(m.text), kind: str(m.kind), src: str(m.src), ...(m.twice ? { twice: 1 } : {}) }), letters: l => ({ id: str(l.id).replace(/\W/g, '') || uid(), ts: +l.ts || Date.now(), open: l.open, text: str(l.text), ...(l.read ? { read: 1 } : {}) }) };
    let n = 0; for (const k in clean) { const have = new Set(S[k].map(x => x.id)); (o.state[k] || []).filter(x => x && isDay(k === 'letters' ? x.open : x.day)).map(clean[k]).forEach(x => { if (!have.has(x.id)) { S[k].push(x); have.add(x.id); if (k === 'entries') n++; } }); }
    for (const id in o.photos || {}) { const p = o.photos[id]; if (/^\w+$/.test(id) && /^data:image\/(jpeg|png|webp);base64,/.test(p)) { const [, b] = p.split(','), a = Uint8Array.from(atob(b), c => c.charCodeAt(0)); await putPhoto(id, new Blob([a], { type: 'image/jpeg' })); } }
    for (const id in o.state.got || {}) if (ALLM.some(m => m[0] === id)) S.got[id] = Math.min(S.got[id] || Infinity, +o.state.got[id] || Date.now()); S.breaths = Math.max(S.breaths, +o.state.breaths || 0); restoreMore(o.state, str, isDay); S.name = S.name || str(o.state.name); if (SKINS[o.state.skin]) S.skin = o.state.skin; { const q = o.state.pet || {}; S.pet.name = S.pet.name || str(q.name).slice(0, 14); S.pet.best = Math.max(S.pet.best || 0, +q.best || 0); SLOTS.forEach(k => { if (WEAR.some(w => w[0] === q[k] && w[2] === k)) S.pet[k] = q[k]; }); if (q.santa) S.pet.santa = 1; S.pet.stage = Math.max(S.pet.stage || 0, +q.stage || 0); if (Array.isArray(q.seen)) S.pet.seen = WEAR.map(w => w[0]).filter(id => q.seen.includes(id)); } if (!S.goals.length && Array.isArray(o.state.goals)) S.goals = o.state.goals.filter(g => GOALS.some(x => x[0] === g)).slice(0, 3); S.why = S.why || str(o.state.why).slice(0, 240); if ([1, 2].includes(o.state.pace)) S.pace = o.state.pace; add2(o.state.gl); S.on = true; save(); newMiles(); S.lvSeen = Math.max(S.lvSeen, stats().lv); save(); syncRem(); close(() => toast(n ? `${n1(n, 'entry', 'entries')} brought back.` : 'Everything in that file was already here.'));
  } catch { toast('That isn’t a MNTL. Daily backup file.'); }
}
const sha = async v => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mntl' + v)); return [...new Uint8Array(b)].map(x => pad(x.toString(16))).join(''); };
function pin(title, ok, gone, stay) {
  let v = ''; const L = layer(`<div class="pin">${stay ? '' : `<button class="ib" data-a="close" aria-label="Close">${X}</button>`}<h1>${title}</h1><div class="pd" aria-live="polite">${'<i></i>'.repeat(4)}</div><div class="pk">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'del'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}" aria-label="${k === 'del' ? 'Delete' : k}">${k === 'del' ? ICON('M20 6H9l-5 6 5 6h11zM12 10l4 4M16 10l-4 4') : k}</button>`).join('')}</div>${stay ? '<button class="lk" id="fg">Forgot it?</button>' : ''}</div>`, { cls: 'full', label: title, gone, stay });
  const put = async k => { if (k === 'del') v = v.slice(0, -1); else if (v.length < 4) v += k; $$('.pd i', L).forEach((d, i) => d.className = i < v.length ? 'on' : ''); tone('tick'); buzz(6); if (v.length === 4) { const r = await ok(v); if (!r) { $('.pd', L).classList.add('no'); setTimeout(() => { v = ''; $('.pd', L).className = 'pd'; $$('.pd i', L).forEach(d => d.className = ''); }, 450); } } };
  $('.pk', L).onclick = e => { const b = e.target.closest('button'); b && put(b.dataset.k); }; L.addEventListener('keydown', e => { if (/^\d$/.test(e.key)) put(e.key); if (e.key === 'Backspace') put('del'); }); return L;
}
let locked = false;
function lock() {
  if (!S.lock || locked) return false; if (S.lock.free && Date.now() > S.lock.free) { S.lock = null; save(); return false; }
  locked = true; const wrap = document.createElement('div'); document.body.classList.add('locked');
  const L = pin('Your code', async v => { if (await sha(v) !== S.lock.h) return false; delete S.lock.free; save(); locked = false; document.body.classList.remove('locked'); const g = goNext; goNext = ''; close(() => g && goTo(g)); return true; }, () => { if (locked) { locked = false; setTimeout(() => lock(), 0); } }, true);
  $('#fg', L).onclick = () => { if (!S.lock.free) { S.lock.free = Date.now() + 864e5; save(); } $('#fg', L).outerHTML = `<p class="mu">The lock comes off by itself at ${new Date(S.lock.free).toLocaleString(loc(), { weekday: 'long', hour: 'numeric', minute: '2-digit' })}. Nothing you’ve written is lost.</p>`; }; return true;
}

/* ---------- First open ---------- */
function onboard() {
  let i = 0, dot; const L = layer(`<div class="flow ob"><header><button class="ib" id="obb" aria-label="Back">${ICON('M15 5l-7 7 7 7')}</button><ol class="pips"></ol><button class="skip" id="obs1">Skip</button></header><div class="stage" id="obs"></div><div class="act"><button class="btn big" id="obn">Go</button></div></div>`, { cls: 'full ink', stay: true, label: 'Welcome', gone: () => { dot && dot.kill(); if (!S.on) setTimeout(onboard, 0); } }), st = $('#obs', L), nx = $('#obn', L), sk = $('#obs1', L), bk = $('#obb', L);
  const mk = (sel, o, m = 2) => { dot = new Dot($(sel, st), { shadow: 'rgba(0,0,0,.5)', alive: 1, live: 1, ...o }); dot.mood(m); }, picked = new Set();
  const P = [
    () => { st.innerHTML = `<div class="s o1"><canvas></canvas><h1><span>Move Now.</span><span>Think Later.</span></h1><p>A daily journal, three small challenges, and someone who grows every time you move.</p><label class="lk">Been here before? Bring your journal back<input type="file" id="obr" accept=".json,application/json" class="vh"></label></div>`; $('#obr', st).onchange = e => restore(e.target.files[0]); mk('canvas', { r: .26, cy: .62 }, 3); nx.textContent = 'Get started'; },
    () => { st.innerHTML = `<div class="s o2"><canvas class="md1"></canvas><h1>What do we call you?</h1><input id="on" maxlength="24" placeholder="First name or nickname" aria-label="Your name" autocomplete="given-name" value="${esc(S.name)}"><p class="hey" aria-live="polite"></p></div>`; mk('canvas', { r: .3, cy: .58 }); const n = $('#on', st), h = $('.hey', st), up = () => { S.name = n.value.trim(); h.textContent = S.name ? `Good to meet you, ${S.name}.` : ''; }; up(); n.oninput = () => { up(); dot.poke(.8); dot.sv += .014; }; n.onkeydown = e => { if (e.key === 'Enter') nx.click(); }; setTimeout(() => n.focus({ preventScroll: true }), 450); },
    () => { st.innerHTML = `<div class="s"><h1>What are you here for?</h1><p>Pick up to three. Everything shapes itself around them.</p>${goalGrid()}</div>`; const lab = () => nx.textContent = S.goals.length ? 'That’s me' : 'Pick one, or just look around'; lab(); wireGoals(st, (on, b) => { lab(); if (on) { const r = $('.gi', b).getBoundingClientRect(); FX.burst(r.left + 18, r.top + 18, 14, [OR], .4); } }); },
    () => { st.innerHTML = `<div class="s wr"><h1>Three months from now, what’s different?</h1><p class="mu">One line. We’ll seal it and hand it back to you then.</p><textarea id="ow" rows="3" maxlength="240" placeholder="I’ve started. I sleep better. I’ve told someone." aria-label="What’s different in three months">${esc(S.why)}</textarea></div>`; const a = $('#ow', st), f = () => { S.why = a.value.trim(); nx.textContent = S.why ? 'Seal it' : 'Skip for now'; }; f(); a.oninput = f; },
    () => { const H = goalHabits().concat([['Get outside', 1], ['Write one good thing', 1], ['Message a mate', 1]]).filter((x, n, A) => A.findIndex(y => y[0] === x[0]) === n).slice(0, 5); if (!picked.size) H.slice(0, 2).forEach(h => picked.add(h[0]));
      st.innerHTML = `<div class="s"><h1>Your starting plan.</h1><p>Keep it small. Change it any time.</p><div class="sh"><h2>Habits</h2></div><div class="grp">${H.map(h => `<button class="gr1 pk1" aria-pressed="${picked.has(h[0])}" data-h="${esc(h[0])}">${TICK(0)}<span><b>${esc(h[0])}</b></span></button>`).join('')}</div><div class="sh"><h2>Daily reflection</h2></div><div class="seg" id="op" style="--k:2;--i:${S.pace - 1}"><button data-v="1" aria-pressed="${S.pace === 1}">Quick, 1 min</button><button data-v="2" aria-pressed="${S.pace === 2}">Full, 3 min</button></div></div>`; nx.textContent = 'Looks good';
      $$('.pk1', st).forEach(b => { const svg = $('.hr', b), set = on => { svg.classList.toggle('f', on); $('.c', svg).setAttribute('r', on ? 17 : 0); b.setAttribute('aria-pressed', on); }; set(picked.has(b.dataset.h)); b.onclick = () => { const h = b.dataset.h, on = !picked.has(h); on ? picked.add(h) : picked.delete(h); set(on); tone(on ? 'pop' : 'tap'); buzz(on ? 12 : 5); }; }); $('#op', st).onclick = e => { const v = +e.target.dataset.v; if (v) { S.pace = v; segSet($('#op', st), e.target); } }; },
    () => { const H = ['beanie', 'cap', 'tee', 'wire'].concat(isXmas() ? ['santa'] : []); st.innerHTML = `<div class="s o3"><h1>This one’s yours.</h1><p>It grows as you do things, and fades a bit if it’s left alone.</p><button class="orb" id="oo" aria-label="Hold to start"><canvas></canvas></button><b class="cueb" id="oc">Hold it to wake it up</b><input id="opn" maxlength="14" placeholder="Give it a name" aria-label="Name" value="${esc(S.pet.name)}"><div class="fl oh">${H.map(id => { const w = WEAR.find(x => x[0] === id); return `<button class="chip" data-w="${id}" aria-pressed="${S.pet[w[2]] === id}">${w[1]}</button>`; }).join('')}</div></div>`; nx.hidden = true; mk('canvas', { r: .22, cy: .6 }); H.forEach(sheetOf);
      $('#opn', st).oninput = e => { S.pet.name = e.target.value.trim(); dot.poke(.5); $('#oc', st).textContent = `Hold ${pn()} to begin`; }; $$('.oh button', st).forEach(b => b.onclick = () => { putOn(b.dataset.w); $$('.oh button', st).forEach(x => { const w = WEAR.find(y => y[0] === x.dataset.w); x.setAttribute('aria-pressed', S.pet[w[2]] === w[0]); }); tone('pop'); buzz([12, 30, 16]); dot.dressed(); });
      holdable($('#oo', st), dot, () => { askTilt(); tone('done'); dot.mood(4); finish(); setTimeout(() => close(() => CARE.test(S.why) ? A.help() : 0), 900); }, ms => { if (ms < 260) { dot.boop(); tone('pop'); } else if (ms < 950) $('#oc', st).textContent = 'Nearly. Keep holding.'; }); }
  ];
  function finish() { const t = today(); picked.forEach(n => { if (!S.habits.some(h => h.name === n)) S.habits.push({ id: uid(), name: n, days: [0, 1, 2, 3, 4, 5, 6], goal: 1, from: t }); }); if (S.why && !CARE.test(S.why)) S.letters.push({ id: uid(), ts: Date.now(), open: plus(t, 90), text: S.why, why: 1 }); S.on = true; S.set = null; S.pet.seen = WEAR.filter(owns).map(w => w[0]); S.pet.stage = petNow().i; save(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { } }
  const show = () => { dot && dot.kill(); dot = null; nx.hidden = false; nx.textContent = 'Next'; P[i](); bk.style.visibility = i ? '' : 'hidden'; sk.style.visibility = i === 1 || i === 2 || i === 4 ? '' : 'hidden'; $('.pips', L).innerHTML = i ? P.slice(1).map((_, j) => `<li class="${j < i ? 'on' : ''}"></li>`).join('') : ''; st.scrollTop = 0; const h = $('h1', st); if (i && h) reveal(h); };
  const go = n => { tone('step'); buzz(10); L.style.setProperty('--sd', n < 0 ? -1 : 1); i = Math.max(0, Math.min(P.length - 1, i + n)); save(); show(); }; nx.onclick = () => go(1); sk.onclick = () => go(1); bk.onclick = () => go(-1); show();
}

/* ---------- Add button ---------- */
function plusMenu() {
  const it = (a, ic, t, s) => `<button class="gr1" data-a="${a}"><i class="gi">${ICON(ic)}</i><span><b>${t}</b><small>${s}</small></span>${CHEV}</button>`;
  sheet('Add', `<div class="grp">${reflected() ? '' : it('s-reflect', 'M12 12m-8 0a8 8 0 1016 0 8 8 0 10-16 0', 'Today’s reflection', 'About two minutes')}${it('s-note', GI.sprint, 'Note', 'Write something down')}${it('s-habit', 'M5 12.500l4.500 4.500L19 7', 'Habit', 'Something to keep up')}${it('s-letter', 'M4 6h16v12H4zM4 7l8 6 8-6', 'Letter to future you', 'Sealed until you say')}</div>`);
}
function ownMove(v0) { const L = sheet('What are you putting off?', `<p>Just the first bit. “Open the laptop”, not “finish the assignment”.</p><input class="in" id="om" maxlength="120" placeholder="The first two minutes of it" aria-label="The first bit"><button class="btn big" id="og">Go</button>`); const i = $('#om', L); if (typeof v0 === 'string') i.value = v0; aiSmaller(L, i); setTimeout(() => i.focus(), 350); const go = () => { const v = i.value.trim(); if (!v) return i.focus(); close(() => moveNow({ text: v, kind: 'courage', src: 'own' })); }; $('#og', L).onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; }

/* ---------- Taps, routes, start ---------- */
const mid = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
const A = {
  close: () => close(), plus: plusMenu, help: () => sheet('Need to talk?', `<p>You don’t need a big reason, or the right words.</p>${lines()}<label class="grp gr1"><span>Showing help for</span><select id="hc">${Object.entries(HELP).map(h => `<option value="${h[0]}"${country() === h[0] ? ' selected' : ''}>${h[1].n}</option>`).join('')}</select></label>`),
  play: el => openChallenge(+el.dataset.i), hab: el => tickHabit(el.dataset.id), habinfo: el => habitInfo(el.dataset.id), newhabit: () => editHabit(), allhabits: () => sheet('All habits', `<div class="grp">${S.habits.map(h => `<button class="gr1" data-a="s-hab" data-id="${h.id}"><span><b>${esc(h.name)}</b><small>${h.days.length === 7 ? 'Every day' : n1(h.days.length, 'day') + ' a week'}</small></span>${CHEV}</button>`).join('')}</div>`),
  reflect: el => reflect(mid(el)), settings, install: installHelp, wpin: () => pinWidget(), nowpin: () => { S.wtip = 1; save(); render(true); }, autob: () => { S.btip = 1; save(); autoSheet(() => render(true)); }, noautob: () => { S.btip = 1; save(); render(true); }, notip: () => { S.tip = 1; save(); render(true); }, recap, jar, letter: el => readLetter(el.dataset.id), open: el => openEntry(el.dataset.id), mile: el => mile(el.dataset.id), miles: allMiles, points: () => location.hash = 'progress',
  goals: () => goalPick(), goalrate: el => { S.gl.push({ g: el.dataset.g, day: today(), v: +el.dataset.v }); save(); const G = el.parentNode; $$('button', G).forEach((b, i) => setTimeout(() => { if (i < +el.dataset.v) { b.classList.add('on'); tone('coin'); buzz(8); } }, i * 70)); coinN = 0; setTimeout(() => { const y = $('#view').scrollTop; render(true); $('#view').scrollTop = y; toast(+el.dataset.v > 3 ? 'Good. Keep doing whatever that is.' : +el.dataset.v > 1 ? 'Noted. Small moves add up.' : 'Fair. It’s early.'); }, 900); }, aimenu: aiMenu, notenow: () => note(), 's-help': () => close(() => A.help()),
  breathtool: breatheTool, focustool: focusTool, decktool: deckTool, ownmove: ownMove, jartool: jarTool, ward: wardrobe, pet: petSheet, album, walk: () => goWalk(), feel: el => feel(+el.dataset.m), card: el => { const c = cardsHad().find(c => c.p === el.dataset.p && c.k === +el.dataset.k); c && postcard(c); }, 's-ward': () => close(wardrobe), 's-keep': () => close(keepUp), keep: () => keepUp(), letterstool: lettersTool,
  goplan: el => moveNow({ text: S.plan.text, kind: 'courage', src: 'plan' }, mid(el)), planno: () => { S.plan = null; save(); render(true); },
  shareline: () => shareLine(pick(LINES, today() + 'ln')), 
  edgeswap: () => { S.edge.i = (S.edge.i + 5) % EDGES.length; save(); tone('tap'); const y = $('#view').scrollTop; render(true); $('#view').scrollTop = y; }, edgedone: () => note({ edge: EDGES[S.edge.i][0], title: 'Your stretch', lead: 'How was it?' }),
  jf: el => { J.f = el.dataset.f; J.n = 40; $$('.fl .chip').forEach(c => c.setAttribute('aria-pressed', c === el)); jBody(); tone('tap'); }, jview: () => { J.v = J.v === 'cal' ? 'list' : 'cal'; J.q = ''; render(true); }, older: () => { J.n += 40; jBody(); },
  jstar: el => { const e = S.entries.find(x => x.id === el.dataset.id); e.fav = !e.fav; save(); tone('tap'); buzz(8); const y = $('#view').scrollTop; jBody(); $('#view').scrollTop = y; }, jdel: el => { buzz(12); wipeEntry(S.entries.find(x => x.id === el.dataset.id)); },
  calm: el => { const d = D(J.m + '-01'); d.setMonth(d.getMonth() + +el.dataset.n); J.m = ymd(d).slice(0, 7); cal($('#jb')); }, calday: el => { const E = S.entries.filter(e => e.day === el.dataset.k); if (E.length === 1) return openEntry(E[0].id); $('#cd1').innerHTML = E.map(item).join(''); paintPhotos($('#cd1')); },
  's-reflect': () => close(() => reflect([innerWidth / 2, innerHeight - 40])), 's-note': () => close(() => note({ at: [innerWidth / 2, innerHeight - 40] })), 's-habit': () => close(() => editHabit()), 's-hab': el => { const id = el.dataset.id; close(() => habitInfo(id)); }, 's-letter': () => close(newLetter), 's-read': el => { const id = el.dataset.id; close(() => readLetter(id)); }
};
document.addEventListener('pointerdown', e => { const b = e.target.closest('button, a, .chip, label.gr1'); if (b && !b.disabled && !b.closest('.orb, .rx, .hc, .pk')) buzz(4); }, { passive: true });
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (f) { if (!/^(jar|hab|jf|jstar|skin)$/.test(el.dataset.a)) tone('tap'); f(el); } });
document.addEventListener('change', e => { if (e.target.id === 'hc') { S.cMan = e.target.value === guess() ? '' : e.target.value; save(); close(() => A.help()); } });
function theme() { const r = document.documentElement; S.theme === 'auto' ? r.removeAttribute('data-theme') : r.dataset.theme = S.theme; const bg = getComputedStyle(r).getPropertyValue('--bg').trim(); const m = $('meta[name=theme-color]'); m && (m.content = bg); paintBar(); }
/* Android app: the bars at the top and bottom of the phone match whatever's on screen. */
function paintBar() { if (!APP) return; const L = LAY[LAY.length - 1], full = L && L.classList.contains('full'); bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), c = full && L.classList.contains('hot') ? OR : full && L.classList.contains('ink') ? INK : bg;
  const dim = '#' + [1, 3, 5].map(i => Math.round(parseInt(bg.slice(i, i + 2), 16) * .45 + 3).toString(16).padStart(2, '0')).join(''); APP.bar(L && !full ? dim : c, c); }
const TABS = ['today', 'journal', 'progress', 'toolkit'], tab = () => { const h = location.hash.slice(1); return V[h] ? h : 'today'; };
let lastTab;
let lastPts = null, FLY = null, JUST = null;
/* Points leave where you earned them and land in the total, one by one. */
let flyRun = 0;
function head() {
  const s = stats(), was = lastPts, up = was != null && s.pts > was && !LAY.length; lastPts = LAY.length && was != null ? was : s.pts;
  $('#topR').innerHTML = `<button class="pp" data-a="points" aria-label="${num(s.pts)} points"><i></i><span>${num(up ? was : s.pts)}</span></button><button class="ib" data-a="settings" aria-label="Settings">${ICON('M4 8h9M17 8h3M15 6v4M4 16h3M11 16h9M9 14v4')}</button>`;
  if (!up) return; if (RM.matches) { $('.pp span').textContent = num(s.pts); return; } const n = Math.min(12, 3 + Math.floor((s.pts - was) / 8)), from = FLY || [innerWidth / 2, innerHeight * .42]; FLY = null; coinN = 0; let landed = 0; const run = ++flyRun;
  for (let i = 0; i < n; i++) setTimeout(() => { const pp = $('.pp i'); if (!pp) return; const b = pp.getBoundingClientRect(), o = document.createElement('i'); o.className = 'orbf'; document.body.append(o); const X0 = from[0] + (Math.random() - .5) * 60, Y0 = from[1] + (Math.random() - .5) * 40, X1 = b.left + 5, Y1 = b.top + 5, cx = X0 + (Math.random() - .5) * 220, cy = Y0 - 60 - Math.random() * 120, t0 = performance.now(), ms = 520 + Math.random() * 160;
    const f = t => { const u = Math.min(1, (t - t0) / ms), e = u * u * (3 - 2 * u), v = 1 - e; o.style.transform = `translate(${v * v * X0 + 2 * v * e * cx + e * e * X1}px, ${v * v * Y0 + 2 * v * e * cy + e * e * Y1}px) scale(${1.3 - e * .5})`; if (u < 1) return requestAnimationFrame(f); o.remove(); const p = $('.pp'); if (!p) return; $('span', p).textContent = num(run === flyRun ? Math.round(was + (s.pts - was) * ++landed / n) : stats().pts); p.classList.remove('up'); void p.offsetWidth; p.classList.add('up'); tone('coin'); buzz(6); }; requestAnimationFrame(f); }, 160 + i * 55);
}
let drawn = '', held3 = null; /* the creature carries on through a redraw instead of starting again */
function render(still) {
  if (LAY.length || !S.on) return; const t = tab(), v = $('#view'), i = TABS.indexOf(t); GL3.quiet = performance.now() + 700; drawn = ver + today();
  held3 = t === 'today' && hero && !hero.dead ? hero : null; if (!held3 && hero) hero.kill(); hero = null; head();
  $$('#nav [data-t]').forEach(x => x.dataset.t === t ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')); $('#nav').style.setProperty('--i', i); $('#ttl').textContent = { today: 'Today', journal: 'Journal', progress: 'Progress', toolkit: 'Toolkit' }[t];
  v.style.setProperty('--dir', i >= TABS.indexOf(lastTab || t) ? 1 : -1); v.className = still === true || lastTab === t ? 'v-' + t : 'v-' + t + ' enter'; V[t](v); if (lastTab !== t) v.scrollTop = 0; lastTab = t; onScroll();
}
let ly = 0; const onScroll = () => { const y = $('#view').scrollTop; if (hero) { hero.sv += Math.max(-.02, Math.min(.02, (y - ly) * .0011)); hero.ty -= Math.max(-6, Math.min(6, (y - ly) * .12)); } ly = y; $('#app').classList.toggle('sc', y > 4); $('#app').classList.toggle('sct', y > 58); };
$('#view').addEventListener('scroll', onScroll, { passive: true });
addEventListener('hashchange', () => { render(); });
let hidAt = 0, shownDay = today();
document.addEventListener('visibilitychange', () => { if (document.hidden) { hidAt = Date.now(); return; } if (Date.now() - hidAt > 12e4) lock(); hero && hero.kick(); if (shownDay !== today()) { shownDay = today(); render(true); } else { const u = $('#un'); if (u) u.textContent = 'New set in ' + untilNew(); } where(); });
setInterval(() => { const u = $('#un'); if (u) u.textContent = 'New set in ' + untilNew(); if (!document.hidden && shownDay !== today()) { shownDay = today(); render(true); } }, 3e4);
/* Notice when someone's landed in another country. */
function where() { const g = guess(); if (S.on && !S.cMan && S.cSeen && g !== S.cSeen && g !== 'XX') toast(`Looks like you’re in ${g === 'US' ? 'the United States' : g === 'GB' ? 'the UK' : HELP[g].n}. Help lines and dates have been switched.`); if (S.cSeen !== g) { S.cSeen = g; save(); if (!LAY.length) render(true); } }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { theme(); render(true); });
let rw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 40) { rw = innerWidth; if (tab() === 'progress') render(true); } });

/* The AI layer finished waking up: show its controls if a screen is open. */
function aiReady() { }
async function boot() {
  addEventListener('pointerup', () => setTimeout(() => { try { S.sound !== false && unlockAudio(); } catch { } }, 60), { once: true }); load(); FX.init(); theme(); if (/Android/.test(navigator.userAgent) || navigator.deviceMemory < 4) document.documentElement.classList.add('lite'); if (APP) { new MutationObserver(() => requestAnimationFrame(paintBar)).observe($('#layers'), { childList: true }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme); } try { history.replaceState({ l: 0 }, '', location.hash || '#today'); } catch { }
  if (HOSTED && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => { SW = r; syncRem(); }).catch(() => { });
  const go = new URLSearchParams(location.search).get('go');
  if (!S.on) onboard(); else { render(); if (!lock() && go) goTo(go); else if (go) goNext = go;  if (!LAY.length) phoneBack(); where(); widgetLater(); if (localStorage.getItem(KEY + '-dirty')) autoLater(9e3); }
  if (go) try { history.replaceState(history.state, '', location.pathname + (location.hash || '#today')); } catch { }
}
boot();
