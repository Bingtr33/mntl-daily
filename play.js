/* The daily game, habits and the toolkit. */

const dayNum = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const lowDay = () => S.entries.some(e => e.day === today() && e.mood === 0);
const boost = () => Math.min(2, 1 + .1 * Math.floor(stats().now / 3));
const BASE = [20, 30, 50, 60], SWEEP = 50;
const aim = (g, lv) => ({ reflex: Math.max(330, 480 - lv * 10), hold: Math.min(45, 15 + lv * 2), good: Math.max(40, 75 - lv * 3), sprint: Math.min(110, 40 + lv * 4), phone: Math.min(30, 10 + lv) })[g];

const likes = () => [...new Set(S.goals.flatMap(g => (GOALS.find(x => x[0] === g) || [, , , []])[3]))];
/* The same three for everyone's day: fixed by the date, then tuned to your level and what you're moving towards. */
function todaySet() {
  const k = today(), dn = dayNum(k); if (!S.set || S.set.day !== k) { S.set = { day: k, lv: stats().lv, swap: 0 }; save(); }
  const low = lowDay(), make = (o, i) => ({ ...o, slot: i, pts: BASE[i], n: aim(o.g, S.set.lv), d: (o.d || '').replace('{n}', aim(o.g, S.set.lv)) });
  const like = likes(), lean = like.length && hash(k + S.set.swap + 'lean') % 10 < 6, pool = lean ? MOVES.filter(m => like.includes(m[0])) : MOVES, mv = pool[(hash(k + 'mv') + S.set.swap * 7) % pool.length], mins = parseInt(mv[2]);
  const L = low ? GENTLE.map(make) : [make(WARM[dn % WARM.length], 0), make({ g: 'move', t: mv[1], m: mv[1], s: Math.max(180, mins * 120), d: `Done inside ${Math.max(3, mins * 2)} minutes.`, k: mv[0], twice: mv[3], swap: 1 }, 1), make(PUSH[dn % PUSH.length], 2)];
  const sp = special(k, country()); if (sp) L.push(make({ g: 'move', t: sp[0], m: sp[1], d: sp[1], sp: 1 }, 3));
  return L.map(c => ({ ...c, done: S.plays.find(p => p.day === k && p.slot === c.slot) }));
}
const swept = () => S.plays.some(p => p.day === today() && p.slot === 'sweep');
const untilNew = () => { const n = new Date(); n.setDate(n.getDate() + (n.getHours() >= 3 ? 1 : 0)); n.setHours(3, 0, 0, 0); const m = Math.ceil((n - Date.now()) / 6e4); return m > 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };

function openChallenge(i) {
  const c = todaySet()[i]; if (!c) return; if (c.done) return toast(`Done. ${c.done.pts} points in the bank.`);
  const p = Math.round(c.pts * boost());
  const L = sheet(['Warm-up', 'Real world', 'Push', 'Today only'][i], `<div class="ci"><h3>${esc(c.g === 'move' ? c.m : c.t)}</h3><p>${esc(c.g === 'move' && c.sp ? 'No clock. Just do it today.' : c.d)}</p><div class="cip"><b>+${p}</b><span>${boost() > 1 ? `${c.pts} × ${+boost().toFixed(1)} for your run` : 'points'}</span></div><button class="btn big" id="cgo">Start</button>${c.swap && S.set.swap < 3 && !lowDay() ? `<button class="btn t" id="csw">Swap it (${3 - S.set.swap} left)</button>` : ''}</div>`);
  $('#cgo', L).onclick = () => { unlockAudio(); close(() => play(c)); };
  const s = $('#csw', L); if (s) s.onclick = () => { S.set.swap++; save(); tone('tap'); close(() => { render(true); openChallenge(i); }); };
}

/* ---------- One screen for every challenge ---------- */
function play(c, tries = 1) {
  if (c.g === 'move') return moveNow({ text: c.m, kind: c.k || 'courage', twice: c.twice, secs: c.s || 0, ch: c, tries });
  let stop = () => { }; const L = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close">${X}</button><b class="ttl">${esc(c.t)}</b><span></span></header><div class="stage gs"></div></div>`, { cls: 'full ink', label: c.t, gone: () => stop() }), box = $('.gs', L);
  const over = (ok, line, again = true) => {
    stop(); stop = () => { }; if (!ok) { tone('tick'); buzz([40, 60, 40]); box.innerHTML = `<div class="s res"><h1>Not yet.</h1><p>${line}</p></div>`; actions(L, [['Go again', () => close(() => play(c, tries + 1))], ['Later', () => close(), 't']]); return; }
    const pts = bank(c, tries); resultScreen(L, box, pts, line);
  };
  stop = ({ reflex: gReflex, hold: gHold, good: gGood, breath: gBreath, sprint: gSprint, phone: gPhone })[c.g](box, c, over, L) || stop;
}
function actions(L, A) { const old = $('.act', L); old && old.remove(); const d = document.createElement('div'); d.className = 'act'; d.innerHTML = A.map((a, i) => `<button class="btn ${a[2] || 'big'}" data-i="${i}">${a[0]}</button>`).join(''); d.onclick = e => { const b = e.target.closest('[data-i]'); b && A[+b.dataset.i][1](); }; ($('.flow', L) || $('.mvn', L)).append(d); $('button', d).focus({ preventScroll: true }); }
function bank(c, tries, slow) {
  const pts = Math.round(c.pts * boost() * (slow ? .5 : 1)), k = today(); S.plays.push({ id: uid(), ts: Date.now(), day: k, slot: c.slot, g: c.g, t: c.t, pts, tries });
  JUST = c.slot; S.sweepNew = false; if ([0, 1, 2].every(i => S.plays.some(p => p.day === k && p.slot === i)) && !swept()) { S.plays.push({ id: uid(), ts: Date.now(), day: k, slot: 'sweep', pts: SWEEP }); S.sweepNew = true; } save(); active(); return pts;
}
function resultScreen(L, box, pts, line, cols) {
  tone('done'); buzz([30, 40, 60]); FX.burst(innerWidth / 2, innerHeight * .38, 100, cols || [OR, OR, BONE]);
  const sw = S.sweepNew, left = [0, 1, 2].filter(i => !S.plays.some(p => p.day === today() && p.slot === i)).length;
  box.innerHTML = `<div class="s res"><b class="pt" data-n="${pts}" data-p="+">+${pts}</b><p>${line}</p><div class="tri">${[0, 1, 2].map(i => `<i class="${S.plays.some(p => p.day === today() && p.slot === i) ? 'on' : ''}"></i>`).join('')}</div><small>${left ? `${left} to go for the sweep` : ''}</small></div>`; countUp(box);
  actions(L, [[sw ? 'Collect your sweep' : 'Done', () => close(() => sw ? sweepScreen() : praise())]]);
}
function sweepScreen() { S.sweepNew = false; save(); const L = layer(`<div class="flow"><div class="stage"><div class="s res"><div class="tri big"><i class="on"></i><i class="on"></i><i class="on"></i></div><h1>Clean sweep.</h1><b class="pt" data-n="${SWEEP}" data-p="+">+${SWEEP}</b><p>All three. ${swpCount() > 1 ? `That’s ${swpCount()} days you’ve cleared the lot.` : 'Your first one.'}</p></div></div></div>`, { cls: 'full hot', at: [innerWidth / 2, innerHeight / 2], label: 'Clean sweep' }); countUp(L); tone('mile'); buzz([40, 60, 40, 60, 120]); setTimeout(() => FX.burst(innerWidth / 2, innerHeight * .4, 140, [INK, BONE]), 350); actions(L, [['Nice', () => close(() => praise()), 'big inkb']]); }
const swpCount = () => S.plays.filter(p => p.slot === 'sweep').length;

/* Tap the second it changes. */
function gReflex(box, c, over, L) {
  let id, on = 0, T = [], dead = false; box.innerHTML = `<button class="rx" id="rx"><span id="rt1">Tap to start</span><small>Five goes. Average under ${c.n} ms.</small><div class="bds">${'<i></i>'.repeat(5)}</div></button>`; const b = $('#rx', box), txt = $('#rt1', box), sm = $('small', b); let st = 'idle';
  const wait = () => { st = 'wait'; b.className = 'rx'; txt.textContent = 'Wait'; sm.textContent = ' '; id = setTimeout(() => { if (dead) return; st = 'go'; b.className = 'rx on'; txt.textContent = 'Now'; requestAnimationFrame(() => on = performance.now()); buzz(10); }, 1100 + Math.random() * 2300); };
  const hit = e => {
    e.preventDefault(); if (st === 'idle') { unlockAudio(); return wait(); } if (st === 'wait') { clearTimeout(id); st = 'early'; txt.textContent = 'Too soon'; sm.textContent = 'That was a guess. Tap to carry on.'; buzz([20, 30, 20]); return; } if (st === 'early') return wait();
    if (st === 'go') { const ms = Math.round(performance.now() - on); T.push(ms); $$('.bds i', b)[T.length - 1].className = 'on'; b.className = 'rx'; txt.textContent = ms + ' ms'; tone('step'); st = 'pause'; if (T.length === 5) { const av = Math.round(T.reduce((x, y) => x + y) / 5), best = S.best.reflex || 9999, pb = av < best; if (pb) { S.best.reflex = av; save(); } id = setTimeout(() => over(av <= c.n, `${av} ms on average.${pb && best < 9999 ? ' That’s your best yet.' : av <= c.n ? '' : ` You need ${c.n}.`}`), 800); } else { sm.textContent = 'Again'; id = setTimeout(wait, 650); } }
  };
  b.addEventListener('pointerdown', hit); b.addEventListener('keydown', e => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) hit(e); }); setTimeout(() => b.focus({ preventScroll: true }), 300); return () => { dead = true; clearTimeout(id); };
}
/* Hold it, and mean it. */
function gHold(box, c, over) {
  box.innerHTML = `<div class="s ctr"><button class="orb" id="ho" aria-label="Hold for ${c.n} seconds"><canvas></canvas></button><b class="big1" id="hs">${c.n}</b><p id="hm">Press, hold, breathe.</p></div>`;
  const b = $('#ho', box), dot = new Dot($('canvas', b), { r: .3, ring: BONE, shadow: 'rgba(0,0,0,.5)', dur: c.n }); let id, sx = 0, sy = 0, live = false;
  const lose = m => { if (!live) return; live = false; clearInterval(id); const got = Math.floor(dot.held * c.n); dot.lift(); over(false, `${m} You got to ${n1(got, 'second')}.`); };
  holdable(b, dot, () => { live = false; clearInterval(id); over(true, `${c.n} seconds without a wobble.`); }, () => lose('You let go.'));
  b.addEventListener('pointerdown', e => { live = true; sx = e.clientX; sy = e.clientY; id = setInterval(() => { $('#hs', box).textContent = Math.max(0, Math.ceil(c.n - dot.held * c.n)); }, 100); $('#hm', box).textContent = 'Stay there.'; });
  b.addEventListener('pointermove', e => { if (live && Math.hypot(e.clientX - sx, e.clientY - sy) > 46) lose('You drifted.'); }); b.addEventListener('pointercancel', () => lose('It slipped.'));
  return () => { clearInterval(id); dot.kill(); };
}
function gBreath(box, c, over) { return breathing(box, () => { addBreath(); over(true, 'Three slow breaths. Better than most people manage all day.'); }); }
/* A clock that keeps its own time, even if the phone naps. */
function clock(secs, tick, end) { const t0 = Date.now(); let dead = false; const f = () => { if (dead) return; const l = secs - (Date.now() - t0) / 1000; tick(Math.max(0, l), l / secs); if (l <= 0) { dead = true; end(); } }; const id = setInterval(f, 200); f(); return () => { dead = true; clearInterval(id); }; }
const mss = s => `${Math.floor(s / 60)}:${pad(Math.ceil(s) % 60 === 0 && s % 60 > 0 ? 0 : Math.floor(s % 60))}`;
function gGood(box, c, over, L) {
  const got = []; let halt = () => { }; box.innerHTML = `<div class="s wr"><div class="clk"><i id="cb"></i></div><h1>Five good things.</h1><p>Anything. The light, your socks, a song.</p><form id="gf"><input id="gi" placeholder="Type one, press enter" autocomplete="off" maxlength="80" enterkeyhint="done" aria-label="A good thing"></form><ul class="gl"></ul></div>`;
  const i = $('#gi', box), go = () => { halt = clock(c.n, (l, p) => { const b = $('#cb', box); if (b) b.style.transform = `scaleX(${p})`; }, () => over(false, `You named ${got.length}. Next time you’ll already have a head start.`)); }; let on = false;
  i.oninput = () => { if (!on) { on = true; go(); } }; $('#gf', box).onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (!v) return; got.push(v); i.value = ''; const li = document.createElement('li'); li.textContent = v; $('.gl', box).prepend(li); tone('step'); buzz(10); if (got.length === 5) { halt(); keepEntry({ wins: got, prompt: 'Five good things' }, L) || over(true, 'Five good things, and they’re in your journal.'); } };
  setTimeout(() => i.focus(), 350); return () => halt();
}
function gSprint(box, c, over, L) {
  let halt = () => { }, on = false, saved = false; box.innerHTML = `<div class="s wr sp1"><div class="clk"><i id="cb"></i></div><div class="spn"><b id="sw1">0</b><span>of ${c.n} words</span><time id="stm">3:00</time></div><textarea id="sx" placeholder="Start typing and don’t stop. Nobody’s reading it but you." aria-label="Write without stopping"></textarea></div>`; const a = $('#sx', box);
  const fin = ok => { if (saved) return; saved = true; halt(); const n = words(a.value); if (n && keepEntry({ text: a.value.trim(), prompt: c.t }, L)) return; over(ok, ok ? `${n} words you didn’t have three minutes ago. They’re in your journal.` : n ? `${n} words. They’re saved in your journal either way.` : 'The page won this one.'); };
  a.onkeydown = e => { if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); a.classList.remove('nod'); void a.offsetWidth; a.classList.add('nod'); } };
  a.oninput = () => { if (!on) { on = true; halt = clock(180, (l, p) => { const b = $('#cb', box); if (b) { b.style.transform = `scaleX(${p})`; $('#stm', box).textContent = mss(l); } }, () => fin(words(a.value) >= c.n)); } const n = words(a.value); $('#sw1', box).textContent = n; if (n >= c.n && !a.dataset.ok) { a.dataset.ok = 1; tone('go'); buzz([20, 40]); actions(L, [['I’m done', () => fin(true)]]); a.focus(); } };
  setTimeout(() => a.focus(), 350); return () => { halt(); if (on && !saved && words(a.value) > 4) { saved = true; S.entries.push({ id: uid(), ts: Date.now(), day: today(), type: 'note', mood: null, text: a.value.trim(), prompt: c.t, photo: null, ...(CARE.test(a.value) ? { care: 1 } : {}) }); save(); } };
}
/* Saves game writing to the journal. If it sounds like someone's struggling, the game stops and help comes first. */
function keepEntry(o, L) { const t = [o.text, ...(o.wins || [])].join(' '), care = CARE.test(t); S.entries.push({ id: uid(), ts: Date.now(), day: today(), type: 'note', mood: null, text: '', photo: null, ...o, ...(care ? { care: 1 } : {}) }); save(); if (care) { $('.stage', L).innerHTML = careHTML(); const a = $('.act', L); a && a.remove(); } return care; }
function gPhone(box, c, over) {
  if (!S.phone) S.phone = { until: Date.now() + c.n * 6e4, n: c.n, day: today() }; save(); let halt; const left = () => (S.phone.until - Date.now()) / 1000;
  box.innerHTML = `<div class="s ctr pd1"><canvas></canvas><b class="big1" id="pt1"></b><p id="pm">Put it face down. Lock it if you like. It’ll keep count.</p></div>`; const dot = new Dot($('canvas', box), { r: .22, shadow: false }); dot.mood(2);
  halt = clock(Math.max(1, left()), l => { const e = $('#pt1', box); if (e) e.textContent = mss(l); }, () => { S.phone = null; save(); over(true, `${c.n} minutes of your own.`); });
  box.onpointerdown = e => { if (e.target.closest('button')) return; $('#pm', box).innerHTML = 'Still going. Put it back down. <button class="lk" id="gv">I give up</button>'; $('#gv', box).onclick = () => { S.phone = null; save(); over(false, 'It got you this time. Happens to everyone.'); }; };
  return () => { halt(); dot.kill(); if (S.phone && Date.now() < S.phone.until - 500) toast('Still counting. Come back when it’s done.'); };
}
function phoneBack() { if (!S.phone) return; if (S.phone.day !== today()) { S.phone = null; return save(); } const c = todaySet()[2]; if (c.g !== 'phone' || c.done) { S.phone = null; return save(); } play(c); }

/* ---------- Five seconds, then you're off ---------- */
function moveNow(m, at) { // {text, kind, src, twice, secs: clock, ch: challenge}
  let id, halt = () => { }, t0 = 0;
  const L = layer(`<div class="mvn"><button class="ib" data-a="close" aria-label="Close">${X}</button><div class="cd"><p>${esc(m.text)}</p><b id="cd" aria-live="assertive"></b></div></div>`, { cls: 'full hot', at: at || [innerWidth / 2, innerHeight * .7], label: 'Move now', gone: () => { clearTimeout(id); halt(); } }), box = $('.mvn', L); let n = 5;
  const tick = () => { if (n === 0) return start(); const b = $('#cd', L); if (!b) return; b.textContent = n; b.className = ''; void b.offsetWidth; b.className = 'slam'; tone('tick'); buzz(15); n--; id = setTimeout(tick, 1000); }; id = setTimeout(tick, 480);
  const head = `<button class="ib" data-a="close" aria-label="Close">${X}</button>`;
  function start() {
    t0 = Date.now(); tone('go'); buzz([60, 40, 90]); box.innerHTML = `${head}<div class="run1"><h1>Move.</h1><p>${esc(m.text)}</p><time id="el">0:00</time>${m.secs ? '<div class="clk"><i id="cb"></i></div>' : ''}</div>`;
    if (m.secs) halt = clock(m.secs, (l, p) => { const e = $('#el', L); if (e) { e.textContent = mss(l); $('#cb', L).style.transform = `scaleX(${p})`; } }, late); else { const i = setInterval(() => { const e = $('#el', L); if (e) e.textContent = mss((Date.now() - t0) / 1000); }, 500); halt = () => clearInterval(i); }
    actions(L, [['Done', () => fin(), 'big inkb'], ['Not this time', () => close(), 't']]);
  }
  function late() { tone('tick'); buzz([40, 60, 40]); $('.run1', L).innerHTML = `<h1>Clock got you.</h1><p>Finish it anyway for half the points, or have another go.</p>`; actions(L, [['Go again', () => close(() => moveNow({ ...m, tries: (m.tries || 1) + 1 })), 'big inkb'], ['Finished it, just slower', () => fin(true), 't']]); }
  function fin(slow) {
    halt(); const rec = { id: uid(), ts: Date.now(), day: today(), text: m.text, kind: m.kind || 'own', src: m.ch ? 'play' : m.src || 'move' }; if (m.twice) rec.twice = 1; S.moves.push(rec); if (m.src === 'plan' && S.plan) S.plan.done = true;
    const run = document.createElement('div'); $('.run1', L).replaceWith(run); const s = Math.round((Date.now() - t0) / 1000);
    if (m.ch) return resultScreen(L, run, bank(m.ch, m.tries || 1, slow), slow ? 'You got there. That’s what counts.' : `Done in ${s < 60 ? n1(s, 'second') : n1(Math.round(s / 60), 'minute')}.`, [INK, BONE]);
    S.sweepNew = false; save(); active(); tone('done'); buzz([30, 40, 60]); FX.burst(innerWidth / 2, innerHeight * .4, 100, [INK, BONE]); run.innerHTML = `<div class="s res"><b class="pt" data-n="15" data-p="+">+15</b><p>You went before the thinking got a word in.</p></div>`; countUp(run); actions(L, [['Done', () => close(() => praise()), 'big inkb']]);
  }
}

/* ---------- Habits ---------- */
const HIDEAS = [['Drink water', 6], ['Get outside', 1], ['Read ten pages', 1], ['Move my body', 1], ['Message a mate', 1], ['No phone in bed', 1], ['Tidy one thing', 1], ['Work on the dream', 1]];
const goalHabits = () => S.goals.flatMap(g => (GOALS.find(x => x[0] === g) || [, , , , []])[4]);
const hDone = (k, id) => (S.hlog[k] || {})[id] || 0, hDue = (h, k) => h.days.includes(D(k).getDay()) && k >= h.from, hFull = (h, k) => hDone(k, h.id) >= h.goal;
const RC = 2 * Math.PI * 15;
const hRing = (h, k) => { const p = Math.min(1, hDone(k, h.id) / h.goal), f = p >= 1; return `<svg viewBox="0 0 36 36" class="hr${f ? ' f' : ''}"><circle cx="18" cy="18" r="15"/><circle class="p" cx="18" cy="18" r="15" stroke-dasharray="${RC}" stroke-dashoffset="${RC * (1 - p)}" transform="rotate(-90 18 18)"/><circle class="c" cx="18" cy="18" r="${f ? 17 : 0}"/><path class="t" d="M11.500 18.500l4.500 4.500 8.500-9.500"/></svg>`; };
const hRow = h => { const k = today(), w = weekOf(k), n = hDone(k, h.id); return `<li class="hab" data-id="${h.id}"><button class="hc" data-a="hab" data-id="${h.id}" aria-label="${esc(h.name)}, ${n} of ${h.goal}${hFull(h, k) ? ', done' : ''}">${hRing(h, k)}${h.goal > 1 && !hFull(h, k) ? `<em>${n || ''}</em>` : ''}</button><button class="hn" data-a="habinfo" data-id="${h.id}"><b>${esc(h.name)}</b><span>${h.goal > 1 ? `${n} of ${h.goal}` : hFull(h, k) ? 'Done' : 'Today'}</span></button><span class="hw" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => plus(w, i)).map(d => `<i class="${hFull(h, d) ? 'on' : hDue(h, d) ? '' : 'no'}"></i>`).join('')}</span></li>`; };
function tickHabit(id) {
  const h = S.habits.find(x => x.id === id), k = today(); if (!h) return; const L = S.hlog[k] ||= {}, was = hFull(h, k); L[id] = was ? 0 : (L[id] || 0) + 1; if (!L[id]) delete L[id]; save(); active();
  const now = hFull(h, k), li = $(`.hab[data-id="${id}"]`), old = $('.hr', li), tmp = document.createElement('div'); tmp.innerHTML = hRow(h); const nw = tmp.firstChild;
  /* change the ring in place so it can animate */
  const p = Math.min(1, hDone(k, id) / h.goal); $('.p', old).style.strokeDashoffset = RC * (1 - p); old.classList.toggle('f', now); $('.c', old).setAttribute('r', now ? 17 : 0); $('.hn', li).innerHTML = $('.hn', nw).innerHTML; $('.hw', li).innerHTML = $('.hw', nw).innerHTML; const e = $('.hc em', li); e && e.remove(); const ne = $('.hc em', nw); ne && $('.hc', li).append(ne); $('.hc', li).setAttribute('aria-label', $('.hc', nw).getAttribute('aria-label'));
  tone(now ? 'step' : 'pop'); buzz(now ? [12, 30, 18] : 8); { const r = old.getBoundingClientRect(); FLY = [r.left + r.width / 2, r.top + r.height / 2]; } head(); hero && (now ? hero.hop(.07) : hero.poke(.8)); if (now) { const b = old.getBoundingClientRect(), due = S.habits.filter(x => hDue(x, k)); FX.burst(b.left + b.width / 2, b.top + b.height / 2, due.every(x => hFull(x, k)) ? 34 : 12, [OR], due.every(x => hFull(x, k)) ? .65 : .35); const nm = prizes(); nm.length && setTimeout(() => celebrate(nm), 500); }
}
function editHabit(h) {
  let days = h ? [...h.days] : [0, 1, 2, 3, 4, 5, 6], goal = h ? h.goal : 1; const DN = [1, 2, 3, 4, 5, 6, 0];
  const L = sheet(h ? 'Edit habit' : 'New habit', `<input id="hn1" class="in" maxlength="40" placeholder="What do you want to keep doing?" value="${h ? esc(h.name) : ''}" aria-label="Habit name">${h ? '' : `<div class="fl in1">${goalHabits().concat(HIDEAS).filter((i, n, A) => !S.habits.some(x => x.name === i[0]) && A.findIndex(y => y[0] === i[0]) === n).map(i => `<button class="chip" data-g="${i[1]}">${i[0]}</button>`).join('')}</div>`}<div class="grp"><div class="gr1"><span>Times a day</span><div class="stp"><button id="hm1" aria-label="Fewer">−</button><b id="hg">${goal}</b><button id="hp1" aria-label="More">+</button></div></div><div class="gr1 col"><span>On these days</span><div class="dys">${DN.map(d => `<button data-d="${d}" aria-pressed="${days.includes(d)}" aria-label="${new Date(2024, 0, 7 + d).toLocaleDateString(loc(), { weekday: 'long' })}">${new Date(2024, 0, 7 + d).toLocaleDateString(loc(), { weekday: 'narrow' })}</button>`).join('')}</div></div></div><button class="btn big" id="hs1">${h ? 'Save' : 'Add habit'}</button>${h ? '<button class="btn t" id="hd1">Delete habit</button>' : ''}`), i = $('#hn1', L);
  $$('.in1 .chip', L).forEach(c => c.onclick = () => { i.value = c.textContent; goal = +c.dataset.g; $('#hg', L).textContent = goal; $$('.in1 .chip', L).forEach(x => x.setAttribute('aria-pressed', x === c)); tone('tap'); });
  const g = n => { goal = Math.max(1, Math.min(12, goal + n)); $('#hg', L).textContent = goal; tone('tick'); buzz(6); }; $('#hm1', L).onclick = () => g(-1); $('#hp1', L).onclick = () => g(1);
  $$('.dys button', L).forEach(b => b.onclick = () => { const d = +b.dataset.d; if (days.includes(d) && days.length === 1) return; days = days.includes(d) ? days.filter(x => x !== d) : [...days, d]; b.setAttribute('aria-pressed', days.includes(d)); tone('tap'); });
  $('#hs1', L).onclick = () => { const name = i.value.trim(); if (!name) { i.focus(); return toast('Give it a name first.'); } if (h) Object.assign(h, { name, days, goal }); else S.habits.push({ id: uid(), name, days, goal, from: today() }); save(); tone('step'); close(); };
  if (h) $('#hd1', L).onclick = () => { const at = S.habits.indexOf(h); S.habits.splice(at, 1); save(); close(() => toast('Habit deleted.', 'Undo', () => { S.habits.splice(at, 0, h); save(); render(true); })); };
}
function habitInfo(id) {
  const h = S.habits.find(x => x.id === id), k = today(); if (!h) return; const a = plus(weekOf(k), -7 * 15), due = [], cells = []; for (let i = 0; i < 112; i++) { const d = plus(a, i); cells.push(`<i class="${d > k ? 'x' : hFull(h, d) ? 'on' : hDone(d, id) ? 'half' : hDue(h, d) ? '' : 'no'}"></i>`); if (d <= k && hDue(h, d)) due.push(d); }
  const last = due.slice(-14), hit = last.filter(d => hFull(h, d)).length, total = Object.values(S.hlog).filter(l => (l[id] || 0) >= h.goal).length; const L = sheet(esc(h.name), `<div class="nums two"><div><dt>Times done</dt><dd>${num(total)}</dd></div><div><dt>Of the last ${last.length}</dt><dd>${hit}</dd></div></div><div class="heat" role="img" aria-label="Last sixteen weeks">${cells.join('')}</div><p class="mu">Last sixteen weeks</p><button class="btn q wide" id="he">Edit</button>`); $('#he', L).onclick = () => close(() => editHabit(h));
}

/* ---------- Toolkit ---------- */
const PAT = [['Settle', [4, 2, 6, 0], 'In 4, hold 2, out 6'], ['Box', [4, 4, 4, 4], 'Four even sides'], ['Wind down', [4, 7, 8, 0], 'In 4, hold 7, out 8']];
const addBreath = () => { S.breaths++; const k = today(); S.bday[k] = (S.bday[k] || 0) + 1; save(); active(); };
function breatheTool() {
  let p = 0, r = 4; const L = sheet('Breathe', `<div class="grp">${PAT.map((x, i) => `<button class="gr1 ck" data-p="${i}" aria-pressed="${i === p}"><span><b>${x[0]}</b><small>${x[2]}</small></span>${ICON('M5 12.500l4.500 4.500L19 7')}</button>`).join('')}</div><div class="grp"><div class="gr1"><span>Rounds</span><div class="stp"><button id="rm" aria-label="Fewer">−</button><b id="rn">${r}</b><button id="rp" aria-label="More">+</button></div></div></div><button class="btn big" id="bg">Start</button><p class="fine">Go at your own pace. If you feel light-headed, stop and breathe normally.</p>`);
  $$('.ck', L).forEach(b => b.onclick = () => { p = +b.dataset.p; $$('.ck', L).forEach(x => x.setAttribute('aria-pressed', x === b)); tone('tap'); }); const g = n => { r = Math.max(2, Math.min(12, r + n)); $('#rn', L).textContent = r; tone('tick'); }; $('#rm', L).onclick = () => g(-1); $('#rp', L).onclick = () => g(1);
  $('#bg', L).onclick = () => { unlockAudio(); close(() => { let stop; const F = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close">${X}</button></header><div class="stage"><div class="s br"></div></div></div>`, { cls: 'full', label: 'Breathe', gone: () => stop() }); stop = breathing($('.br', F), () => { addBreath(); close(() => praise() || toast('Good. Carry on.')); }, PAT[p][1], r); }); };
}
function focusTool() {
  let m = 25; const O = [5, 15, 25, 50], L = sheet('Focus', `<p>One thing. The dot shrinks as you go. When it’s a full stop, you’re done.</p><input class="in" id="fw" maxlength="60" placeholder="What are you working on?" aria-label="What are you working on?"><div class="seg" style="--k:4;--i:2">${O.map(o => `<button data-m="${o}" aria-pressed="${o === m}">${o} min</button>`).join('')}</div><button class="btn big" id="fg1">Start</button>`);
  $('.seg', L).onclick = e => { if (!e.target.dataset.m) return; m = +e.target.dataset.m; segSet($('.seg', L), e.target); };
  $('#fg1', L).onclick = () => { const what = $('#fw', L).value.trim(); unlockAudio(); close(() => { let halt = () => { }; const F = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Stop">${X}</button><b class="ttl">${esc(what || 'Focus')}</b><span></span></header><div class="stage"><div class="s ctr pd1"><canvas></canvas><b class="big1" id="ft"></b></div></div></div>`, { cls: 'full ink', label: 'Focus', gone: () => { halt(); dot.kill(); } }), dot = new Dot($('canvas', F), { r: .34, shadow: false }); dot.ease = .02;
    halt = clock(m * 60, (l, p) => { $('#ft', F).textContent = mss(l); dot.scaleTo = .1 + .9 * Math.max(0, p); dot.kick(); }, () => { S.sess.push({ id: uid(), ts: Date.now(), day: today(), min: m, what }); save(); active(); if (SW && document.hidden && Notification.permission === 'granted') SW.showNotification('Time’s up.', { body: what || `${m} minutes, done.`, icon: 'icon-192.png', badge: 'badge.png' }); $('.stage', F).innerHTML = `<div class="s res"><b class="pt" data-n="${m}" data-p="+">+${m}</b><p>${m} minutes on ${esc(what || 'one thing')}. Full stop.</p></div>`; countUp(F); tone('done'); FX.burst(innerWidth / 2, innerHeight * .4, 100); actions(F, [['Done', () => close(() => praise())]]); }); }); };
}
/* A stack of small moves. Throw one away, keep one, go. */
function deckTool() {
  const used = []; const next = () => { let m; do m = MOVES[Math.floor(Math.random() * MOVES.length)]; while (used.slice(-20).includes(m)); used.push(m); return m; };
  const L = layer(`<div class="flow"><header><button class="ib" data-a="close" aria-label="Close">${X}</button><b class="ttl">Pick a move</b><span></span></header><div class="stage dk1"><div class="deck"></div></div><div class="act"><button class="btn big" id="dg">Go with this one</button><button class="btn t" id="dn">Throw it</button></div></div>`, { cls: 'full', label: 'Pick a move' }), box = $('.deck', L); let q = [next(), next(), next()], top;
  const card = m => { const c = document.createElement('div'); c.className = 'dc'; c.innerHTML = `<span>${KINDS[m[0]]}</span><h2>${esc(m[1])}</h2><small>About ${m[2]}</small>`; c.m = m; return c; };
  const lay = () => { [...box.children].reverse().forEach((c, i) => { c.style.setProperty('--d', i); }); top = box.lastElementChild; };
  [...q].reverse().forEach(m => box.append(card(m))); lay();
  const toss = (dir, dx = 0, v = 0) => { const c = top; c.classList.add('fly'); buzz(12); tone('tap'); const to = dir * (innerWidth + 240); spring({ from: dx, to, v, k: 140, d: 24, on: x => c.style.transform = `translateX(${x}px) rotate(${x * .04}deg)`, done: () => c.remove() }); const n = card(next()); n.style.setProperty('--d', 3); box.prepend(n); const live = [...box.children].filter(x => !x.classList.contains('fly')).reverse(); requestAnimationFrame(() => live.forEach((x, i) => x.style.setProperty('--d', i))); top = live[0]; };
  let x0 = null, dx = 0, v = 0, lt = 0;
  box.addEventListener('pointerdown', e => { if (!top || !top.contains(e.target)) return; x0 = e.clientX; dx = v = 0; lt = e.timeStamp; box.setPointerCapture(e.pointerId); top.classList.add('drag'); });
  box.addEventListener('pointermove', e => { if (x0 === null) return; const n = e.clientX - x0, dt = Math.max(1, e.timeStamp - lt); v = .7 * v + .3 * (n - dx) / dt * 1000; dx = n; lt = e.timeStamp; top.style.transform = `translateX(${dx}px) rotate(${dx * .04}deg)`; });
  const end = () => { if (x0 === null) return; x0 = null; const c = top; c.classList.remove('drag'); if (Math.abs(dx) > 110 || Math.abs(v) > 600) toss(Math.sign(Math.abs(v) > 600 ? v : dx), dx, v); else spring({ from: dx, to: 0, v, k: 420, d: 26, on: x => c.style.transform = `translateX(${x}px) rotate(${x * .04}deg)`, done: () => c.style.transform = '' }); };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  $('#dn', L).onclick = () => toss(-1); $('#dg', L).onclick = () => { const m = top.m; unlockAudio(); close(() => moveNow({ text: m[1], kind: m[0], twice: m[3], src: 'more' })); };
}
function jarTool() { const A = goodThings(); const L = sheet('Good things', A.length ? `<p>${n1(A.length, 'thing')} you’ve done, in your words.</p><div class="jar" id="jar" aria-live="polite"></div><button class="btn big" data-a="jar">Pull one out</button>` : '<p>Every thing you did that you write down lands here, ready for a day when you need reminding.</p><button class="btn big" data-a="close">Okay</button>'); if (A.length) setTimeout(jar, 380); }
const goodThings = () => S.entries.filter(e => !e.care).flatMap(e => (e.wins || []).filter(Boolean).map(w => [w, e.day]));
let lastJar = -1;
function jar() { const A = goodThings(), b = $('#jar'); if (!A.length || !b) return; let i = Math.floor(Math.random() * A.length); if (i === lastJar) i = (i + 1) % A.length; lastJar = i; b.innerHTML = `<div class="slip"><h3>${esc(A[i][0])}</h3><span>${ago(A[i][1])}</span></div>`; tone('step'); buzz(12); }
function dotTool() { const s = stats(); const L = sheet('Your dot', `<canvas class="dp"></canvas><p class="mu ctr1">New finishes open as you show up.</p><div class="sk">${SKINS.map((k, i) => `<button data-a="skin" data-i="${i}" class="${k[1] > s.days ? 'no' : ''}" aria-pressed="${(S.skin || 0) === i}"><canvas width="74" height="74"></canvas><b>${k[0]}</b><span>${k[1] > s.days ? k[1] + ' days' : 'Yours'}</span></button>`).join('')}</div>`, { gone: () => d.kill() }), d = new Dot($('.dp', L), { r: .36, shadow: false }); $$('.sk canvas', L).forEach((c, i) => skinStill(c, i)); L._dot = d; }
function lettersTool() { const t = today(); sheet('Letters to future you', `<p>Write it now. It stays shut until the day you pick.</p>${S.letters.length ? `<div class="grp">${[...S.letters].sort((a, b) => a.open < b.open ? -1 : 1).map(l => { const o = l.open <= t; return `<button class="gr1" data-a="s-read" data-id="${l.id}"${o ? '' : ' disabled'}><span><b>${o ? (l.read ? 'Opened' : 'Ready to open') : 'Sealed'}</b><small>${o ? 'Written ' + ago(dayOf(l.ts)).toLowerCase() : `Opens ${fmt(l.open, { day: 'numeric', month: 'long', year: 'numeric' })}`}</small></span>${o ? CHEV : ''}</button>`; }).join('')}</div>` : ''}<button class="btn big" data-a="s-letter">Write one</button>`); }
