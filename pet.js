/* The creature. It lives off what you do: every move, note, habit and challenge feeds it.
   Leave it alone and its colour fades and it droops. It never dies, never shrinks, and one small thing brings it straight back. */

const pn = () => S.pet.name || 'Dot';
/* [things done, name, size, what's new] */
const STAGES = [[0, 'Brand new', .76, ''], [4, 'Finding its feet', .82, 'It grew feet.'], [14, 'Little one', .87, 'It grew arms. It waves now.'], [40, 'Mover', .92, 'Bigger, brighter, and getting confident.'], [110, 'Big one', .97, 'It’s hard to miss these days.'], [280, 'Giant', 1.02, 'Look at the size of it. You did that.']];
const fed = () => { const s = stats(); return S.entries.length + s.moves + S.plays.filter(p => p.slot !== 'sweep' && p.g !== 'move').length + s.hab + S.sess.length + Math.floor(S.breaths); };
const stageOf = n => { let i = 0; STAGES.forEach((x, j) => { if (n >= x[0]) i = j; }); return i; };
/* How bright it is, from full days missed. Today doesn't count against you until it's over. */
function vigour() { const L = [...stats().act].sort(), last = L[L.length - 1]; if (!last) return 1; const miss = gap(last, today()) - 1; return miss <= 0 ? 1 : [.8, .56, .38, .24, .14][Math.min(miss, 5) - 1]; }
function petNow() { const n = fed(), i = stageOf(n), nx = STAGES[i + 1], t = nx ? (n - STAGES[i][0]) / (nx[0] - STAGES[i][0]) : 1; return { n, i, t, size: nx ? STAGES[i][2] + (nx[2] - STAGES[i][2]) * t : STAGES[i][2], v: vigour(), left: nx ? nx[0] - n : 0, next: nx }; }
const petLine = p => p.v < .3 ? `${pn()}’s gone pale. One small move brings the colour back.` : p.v < .7 ? `${pn()}’s fading a bit. It perks up when you do something.` : '';

/* ---------- What it wears. Every piece is branded, 3D-rendered, and earned. ---------- */
/* [id, name, slot, what unlocks it, how many, how to say it] */
const WEAR = [
  ['beanie', 'Beanie', 'hat', 'days', 0], ['cap', 'Cap', 'hat', 'days', 0], ['bucket', 'Bucket hat', 'hat', 'plays', 5, 'Win 5 challenges'], ['santa', 'Santa hat', 'hat', 'xmas', 1, 'Comes round in December'], ['straw', 'Straw hat', 'hat', 'days', 5, 'Show up 5 days'], ['phones', 'Headphones', 'hat', 'breaths', 5, 'Breathe 5 times'], ['felt', 'Felt hat', 'hat', 'wins', 20, 'Note 20 good things'], ['crown', 'Crown', 'hat', 'sweeps', 7, 'Sweep 7 days'],
  ['wire', 'Wire frames', 'eye', 'days', 0], ['shades', 'Shades', 'eye', 'plays', 10, 'Win 10 challenges'], ['aviator', 'Aviators', 'eye', 'edges', 1, 'Finish a weekly stretch'],
  ['tee', 'Tee', 'top', 'days', 0], ['hoodie', 'Hoodie', 'top', 'days', 3, 'Show up 3 days'], ['hoodie-sand', 'Sand hoodie', 'top', 'moves', 25, 'Make 25 moves']
];
const isXmas = () => new Date().getMonth() === 11;
const owns = w => w[3] === 'xmas' ? isXmas() || !!S.pet.santa : stats()[w[3]] >= w[4];
const SHEETS = {}; /* id -> image, loaded only when needed */
function sheetOf(id) { if (!id) return null; let im = SHEETS[id]; if (!im) { im = SHEETS[id] = new Image(); im.onload = () => { im.ok = true; if (RM.matches && hero) hero.draw(); }; im.src = `wear-${id}.webp`; } return im.ok ? im : null; }
const FRAMES = 7;
/* One frame of a turnaround, laid over the creature. u: {cx, cy, R, sx, sy, yaw (-1..1), rot, lift} */
function drawWear(c, id, u) {
  const im = sheetOf(id); if (!im) return; const w = im.width / FRAMES, f = Math.max(0, Math.min(FRAMES - 1, Math.round((u.yaw + 1) / 2 * (FRAMES - 1)))), top = WEAR.find(x => x[0] === id)[2] === 'top';
  c.save(); c.translate(u.cx, u.cy + (u.lift || 0)); c.rotate(u.rot || 0); c.scale(u.R * u.sx, u.R * u.sy); c.imageSmoothingQuality = 'high'; if (u.fade) c.globalAlpha = u.fade; c.drawImage(im, f * w, 0, w, im.height, -1.8, top ? -1.48 : -2.28, 3.6, 2.9); c.restore();
}
function putOn(id) { const w = WEAR.find(x => x[0] === id); S.pet[w[2]] = S.pet[w[2]] === id ? '' : id; if (id === 'santa') S.pet.santa = 1; save(); }

let THUMB;
function wardrobe() {
  if (!THUMB) { THUMB = new Image(); THUMB.onload = () => THUMB.ok = true; THUMB.src = 'wear-thumbs.webp'; }
  let slot = 'hat'; const T = [['hat', 'Hats'], ['eye', 'Glasses'], ['top', 'Clothes'], ['skin', 'Finish']];
  const L = layer(`<div class="flow wdr"><header><button class="ib" data-a="close" aria-label="Close">${X}</button><b class="ttl">${esc(pn())}</b><button class="ib" id="wsh" aria-label="Share a photo">${ICON('M12 15V4M8 8l4-4 4 4M5 13v7h14v-7')}</button></header><button class="wst" id="wst" aria-label="Poke ${esc(pn())}"><canvas></canvas></button><div class="wsb"><div class="seg" style="--k:4;--i:0">${T.map(t => `<button data-s="${t[0]}" aria-pressed="${t[0] === slot}">${t[1]}</button>`).join('')}</div><div class="wg" id="wg"></div></div></div>`, { cls: 'full', at: [innerWidth / 2, innerHeight * .4], label: 'Wardrobe', gone: () => d.kill() });
  const d = new Dot($('canvas', L), { r: .27, cy: .6, live: 1, alive: 1 }); boopable($('#wst', L), d);
  const show = () => {
    const g = $('#wg', L); if (slot === 'skin') { g.innerHTML = SKINS.map((k, i) => `<button data-k="${i}" class="${k[1] > stats().days ? 'no' : ''}" aria-pressed="${(S.skin || 0) === i}"><canvas></canvas><b>${k[0]}</b><small>${k[1] > stats().days ? `Show up ${k[1]} days` : 'Yours'}</small></button>`).join(''); $$('canvas', g).forEach((c, i) => skinStill(c, i)); }
    else { g.innerHTML = WEAR.filter(w => w[2] === slot).map(w => `<button data-w="${w[0]}" class="${owns(w) ? '' : 'no'}" aria-pressed="${S.pet[slot] === w[0]}"><canvas width="220" height="176"></canvas><b>${w[1]}</b><small>${owns(w) ? 'Yours' : w[5]}</small></button>`).join(''); const go = () => { if (!g.isConnected) return; if (!THUMB.ok) return setTimeout(go, 80); $$('[data-w]', g).forEach(b => { const n = WEAR.findIndex(w => w[0] === b.dataset.w); $('canvas', b).getContext('2d').drawImage(THUMB, n % 7 * 220, (n / 7 | 0) * 176, 220, 176, 0, 0, 220, 176); }); }; go(); }
  };
  $('.seg', L).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; slot = b.dataset.s; segSet($('.seg', L), b); show(); $('#wg', L).scrollTop = 0; };
  $('#wg', L).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('no')) { b.classList.remove('nod'); void b.offsetWidth; b.classList.add('nod'); buzz([15, 40, 15]); d.shy(); return; } if (b.dataset.k) wear(+b.dataset.k); else putOn(b.dataset.w); $$('button', $('#wg', L)).forEach(x => x.setAttribute('aria-pressed', x.dataset.k ? +x.dataset.k === (S.skin || 0) : S.pet[slot] === x.dataset.w)); tone('pop'); buzz([12, 30, 16]); d.dressed(); };
  $('#wsh', L).onclick = () => sharePet(); show();
}
/* A clean portrait for sharing. Nothing personal in it. */
async function sharePet() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); g.fillStyle = INK; g.fillRect(0, 0, 1080, 1350); try { await document.fonts.load('100px Anton'); } catch { }
  const box = document.createElement('canvas'); box.style.cssText = 'position:fixed;left:-2000px;top:0;width:540px;height:560px'; document.body.append(box); const d = new Dot(box, { r: .27, cy: .6, live: 1, still: 1 }); d.wash = 0; await new Promise(r => setTimeout(r, 60)); d.draw(); g.drawImage(box, 0, 60, 1080, 1120); d.kill(); box.remove();
  g.fillStyle = BONE; g.textAlign = 'center'; g.font = '110px Anton, Impact, sans-serif'; g.fillText(pn().toUpperCase().slice(0, 14), 540, 1200); g.font = '44px Anton, Impact, sans-serif'; g.fillText('MNTL. DAILY', 540, 1290); c.toBlob(b => saveFile('MNTL Daily.png', b, 'image/png', true), 'image/png');
}
/* A quick look at how it's going. */
function petSheet() {
  const p = petNow(), s = stats(), L = sheet(esc(pn()), `<canvas class="dp"></canvas><p class="mu ctr1">${petLine(p) || `${STAGES[p.i][1]}. ${p.v === 1 && s.act.has(today()) ? 'Bright as anything today.' : 'Waiting for you today.'}`}</p><div class="grp"><div class="gr1 col"><span><b>${STAGES[p.i][1]}</b><small>${p.next ? `${p.left} more ${p.left === 1 ? 'thing' : 'things'} until ${p.next[1].toLowerCase()}` : 'Fully grown. Still growing.'}</small></span><div class="bar"><i style="width:${Math.max(3, p.t * 100)}%"></i></div></div><label class="gr1"><span>Name</span><input id="pnm" maxlength="14" value="${esc(S.pet.name)}" placeholder="Dot"></label></div><button class="btn big" data-a="s-ward">Open the wardrobe</button><p class="fine">Everything you do feeds it. It fades when it’s been on its own for a few days, and comes back the second you do something.</p>`, { gone: () => { d.kill(); } }), d = new Dot($('.dp', L), { r: .26, cy: .6, live: 1, alive: 1 }); $('#pnm', L).onchange = e => { S.pet.name = e.target.value.trim(); save(); };
}
/* Soft light when a hold finishes. One slow bloom, never a strobe. */
function bloom(x, y) { const b = document.createElement('i'); b.className = 'bloom'; b.style.left = x + 'px'; b.style.top = y + 'px'; document.body.append(b); setTimeout(() => b.remove(), 1000); }
/* Shake the phone and it goes dizzy. */
let shook = 0; addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const g = Math.hypot(a.x, a.y, a.z), n = Date.now(); if (g > 24 && n - shook > 2600 && hero && !LAY.length) { shook = n; hero.dizzy(); } }, { passive: true });
/* It's pleased for you. After a rough day it just sits with you instead. */
function cheer(cv, shadow, skin, soft) { if (!cv) return; const d = new Dot(cv, { r: .25, cy: .62, live: 1, alive: 1, glow: !skin, shadow: shadow || 'rgba(0,0,0,.35)', ...(skin == null ? {} : { skin }) }); d.scale = .5; d.washTo = 0; d.mood(soft ? 2 : 4, 1); if (!soft) d.joy = 1.6; (soft ? [] : [120, 620, 1150]).forEach((t, i) => setTimeout(() => { if (!d.dead) { d.hop(.15 - i * .035); d.joy = 1.2; } }, t)); cv.onpointerdown = () => { d.boop(); tone('pop'); buzz([8, 30, 12]); }; return d; }
