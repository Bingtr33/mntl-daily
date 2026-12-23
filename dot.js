/* The dot. MNTL.'s full stop as a soft body: it breathes, squashes, sags and flies.
   Also: the badge artwork and the full-screen particle bursts, which are all made of the same dot. */

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const OR = '#FF5A1F', INK = '#0E0E0D', BONE = '#EDE8DF';

/* How each mood moves. sag: heavier at the bottom. wide: squash. wob: edge ripple. hop: bounce. */
const BODY = [
  { sag: .34, wide: .16, wob: .012, sp: .45, hop: 0, sz: .92, li: .7 },
  { sag: .12, wide: .3, wob: .01, sp: .5, hop: 0, sz: .92, li: .84 },
  { sag: 0, wide: 0, wob: .014, sp: .9, hop: .015, sz: 1, li: 1 },
  { sag: -.03, wide: -.03, wob: .024, sp: 1.5, hop: .06, sz: 1.04, li: 1.04 },
  { sag: -.08, wide: -.07, wob: .042, sp: 2.4, hop: .13, sz: 1.08, li: 1.1 }
];

/* Where the light and the dot lean: towards a mouse, or with the tilt of the phone. */
const LOOK = { x: 0, y: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { LOOK.x = e.clientX / innerWidth * 2 - 1; LOOK.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
let tilt0 = null;
function onTilt(e) { if (e.gamma == null) return; if (!tilt0) tilt0 = [e.beta, e.gamma]; tilt0[0] += (e.beta - tilt0[0]) * .01; tilt0[1] += (e.gamma - tilt0[1]) * .01; LOOK.x = Math.max(-1, Math.min(1, (e.gamma - tilt0[1]) / 22)); LOOK.y = Math.max(-1, Math.min(1, (e.beta - tilt0[0]) / 22)); }
if (!(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission)) addEventListener('deviceorientation', onTilt, { passive: true });
const askTilt = () => { try { if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then(r => r === 'granted' && addEventListener('deviceorientation', onTilt, { passive: true })).catch(() => { }); } catch { } };

class Dot {
  /* o: {r: radius as a share of the box, color, week: [bool x7], hold: fn, ring} */
  constructor(cv, o = {}) {
    this.cv = cv; this.o = o; this.c = cv.getContext('2d');
    this.n = 56; this.p = Array.from({ length: this.n }, () => ({ d: 0, v: 0 }));
    this.b = { ...BODY[2] }; this.to = { ...BODY[2] };
    this.scale = 1; this.scaleTo = 1; this.ease = .08;
    this.held = 0; this.sq = this.sv = 0; this.glow = 0; this.lx = this.ly = this.ax = this.ay = 0; this.next = 4 + Math.random() * 4; this.hopv = 0; this.hopy = 0; this.down = false; this.px = this.py = 0; this.tx = this.ty = 0;
    this.color = o.color || OR; this.t = Math.random() * 9; this.last = 0; this.dead = false; this.rip = [];
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(cv);
    this.io = new IntersectionObserver(e => { this.vis = e[0].isIntersecting; this.vis && this.kick(); }); this.io.observe(cv);
    this.size(); this.vis = true; this.kick();
  }
  size() {
    const b = this.cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2);
    if (!b.width) return;
    this.w = b.width; this.h = b.height; this.cv.width = b.width * q; this.cv.height = b.height * q; this.c.setTransform(q, 0, 0, q, 0, 0);
    this.R = Math.min(this.w, this.h) * (this.o.r || .34);
    if (RM.matches) this.draw();
  }
  mood(i) { this.to = { ...BODY[i] }; this.poke(.5); }
  poke(f = 1) { this.sv += .022 * f; this.p.forEach((q, i) => { q.v += Math.sin(i / this.n * Math.PI * 6 + this.t) * .02 * f; }); this.kick(); }
  hop(v = .06) { this.hopv += v; this.sv -= v * .35; this.kick(); }
  /* press at a point, relative to the centre */
  press(x, y) { this.down = true; this.px = x; this.py = y; this.rip.push(0); this.kick(); }
  drag(x, y) { this.px = x; this.py = y; }
  lift() { if (!this.down) return; this.down = false; this.sv += .012; this.poke(2.4); }
  kick() { if (!this.raf && !this.dead) { if (!this.busy) this.last = 0; this.raf = requestAnimationFrame(t => this.step(t)); } }
  step(now) {
    this.raf = 0; this.busy = true;
    if (this.dead || !this.cv.isConnected) return this.kill();
    if (!this.vis || document.hidden) return void (this.busy = false);
    const dtRaw = this.last ? now - this.last : 16, dt = Math.min(.034, dtRaw / 1000); this.last = now;
    const f = dt * 60; GL3.pace(dtRaw);
    for (const k in this.to) this.b[k] += (this.to[k] - this.b[k]) * .07 * f;
    this.t += dt * this.b.sp; this.scale += (this.scaleTo - this.scale) * this.ease * f;
    if (this.o.hold && this.down) { this.held = Math.min(1, this.held + dt / (this.o.dur || .85)); if (this.held === 1 && !this.fired) { this.fired = true; this.down = false; this.o.hold(); } }
    else if (this.held) this.held = Math.max(0, this.held - dt * 2.4);
    const a0 = Math.atan2(this.py, this.px), m = Math.hypot(this.px, this.py) / (this.R || 1);
    const want = this.p.map((q, i) => {
      if (!this.down) return 0; if (m <= .25) return -.09;
      const a = i / this.n * Math.PI * 2; let g = Math.abs(a - ((a0 + Math.PI * 2) % (Math.PI * 2))); g = Math.min(g, Math.PI * 2 - g);
      return Math.exp(-g * g * 2.2) * (m > 1 ? Math.min(.35, (m - 1) * .5) : -.16) - .05;
    });
    /* Small fixed steps from a frozen copy, so it stays soft and never winds itself up on slow screens. */
    const sub = Math.max(1, Math.ceil(f / .5)), e = f / sub;
    for (let j = 0; j < sub; j++) {
      const d = this.p.map(q => q.d), N = this.n;
      this.p.forEach((q, i) => { q.v += ((want[i] - d[i]) * .06 + (d[(i + N - 1) % N] + d[(i + 1) % N] - 2 * d[i]) * .16) * e; q.v *= Math.pow(.9, e); });
      this.p.forEach(q => { q.d += q.v * e; });
      this.sv += ((this.down ? .15 : 0) - this.sq) * .075 * e; this.sv *= Math.pow(.9, e); this.sq += this.sv * e;
    }
    this.glow += ((this.down ? 1 : 0) - this.glow) * .1 * f;
    const k = this.down ? .1 : 0;
    this.tx += (this.px * k - this.tx) * .12 * f; this.ty += (this.py * k - this.ty) * .12 * f;
    this.ax += (LOOK.x - this.ax) * .07 * f; this.ay += (LOOK.y - this.ay) * .07 * f;
    if (this.o.alive && !this.down) { this.next -= dt; if (this.next < 0) { this.next = 4 + Math.random() * 6; Math.random() < .5 ? this.hop(.05) : this.poke(1.1); } }
    this.hopv += (-this.hopy * .09 - this.hopv * .13) * f; this.hopy += this.hopv * f;
    this.rip = this.rip.map(v => v + dt * .9).filter(v => v < 1);
    this.draw();
    /* a hop or poke during this step may already have asked for the next frame: never run two loops */
    if (!this.raf && (!RM.matches || this.down || this.held || Math.abs(this.scale - this.scaleTo) > .002)) this.raf = requestAnimationFrame(t => this.step(t));
    this.busy = false;
  }
  rad(a) {
    const b = this.b, t = this.t;
    let r = 1 + b.wob * (Math.sin(a * 3 + t * 1.7) + Math.sin(a * 2 - t * 1.2) + .6 * Math.sin(a * 5 + t * 2.3));
    r *= 1 + b.sag * .42 * Math.max(0, Math.sin(a)) * Math.abs(Math.cos(a)) * 1.5 - b.sag * .22 * Math.max(0, -Math.sin(a));
    return r;
  }
  draw() {
    const { c, w, h, R, b, t } = this; if (!w) return;
    c.clearRect(0, 0, w, h);
    const hop = Math.abs(Math.sin(t * 1.25)) * b.hop, land = b.hop ? Math.pow(1 - Math.abs(Math.sin(t * 1.25)), 3) * b.hop * 1.1 : 0;
    const s = this.scale * b.sz * (1 + Math.sin(t * .9) * .012), cx = w / 2 + this.tx + this.ax * R * .06, cy = h / 2 + this.ty + this.ay * R * .05 - (hop + this.hopy) * R + (b.sag > 0 ? b.sag * R * .16 : 0);
    const sx = s * (1 + b.wide * .5 + land), sy = s * (1 - b.wide * .55 - land);
    this.cx = cx; this.cy = cy;
    const st = this.o.week, tilt = -.38, sats = [], skin = this.o.skin ?? (S.skin || 0);
    let flat = GL3.off;
    const sat = front => st && st.forEach((on, i) => {
      const a = t * .28 + i / 7 * Math.PI * 2, z = Math.sin(a); if ((z > 0) !== front) return;
      const near = on && flat ? 1 : on ? .9 + .13 * Math.sin(t * .37 + i * 1.9) : 1, X = Math.cos(a) * R * 1.52 * near, Y = z * R * .42, x = w / 2 + X * Math.cos(tilt) - Y * Math.sin(tilt), y = h / 2 + X * Math.sin(tilt) + Y * Math.cos(tilt), q = R * .062 * (1 + z * .28);
      c.beginPath(); c.arc(x, y, q, 0, 7);
      if (on) { if (!flat) return void sats.push([(x - w / 2) / R, (y - h / 2) / R, -z * 1.75, .115 + z * .02]); c.fillStyle = this.color; c.fill(); } else { c.lineWidth = 1.5; c.strokeStyle = this.o.quiet || '#6b665c'; if (!front) { c.fillStyle = this.o.bg || INK; c.fill(); } else if (Math.hypot(x - cx, y - cy) < R * s * 1.12) return; c.stroke(); }
    });
    if (this.o.shadow !== false && this.o.glow !== false) { const gr = Math.min(w, h) / 2, G = c.createRadialGradient(w / 2, h / 2, R * .5, w / 2, h / 2, gr), k = (skin === 2 || skin === 6 ? .1 : .2) * b.li + this.glow * .16; G.addColorStop(0, `rgba(255,90,31,${k})`); G.addColorStop(1, 'rgba(255,90,31,0)'); c.fillStyle = G; c.fillRect(0, 0, w, h); }
    if (this.o.shadow !== false) { c.fillStyle = this.o.shadow || 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(w / 2, h / 2 + R * 1.17, R * .72 * sx * (1 - hop * 1.6), R * .07, 0, 0, 7); c.fill(); }
    this.rip.forEach(v => { c.strokeStyle = this.color; c.globalAlpha = (1 - v) * .5; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R * s * (1 + v * .7), 0, 7); c.stroke(); c.globalAlpha = 1; });
    sat(false);
    let img = null;
    if (!flat) { if (st) { const keep = c.globalAlpha; c.globalAlpha = 0; sat(true); c.globalAlpha = keep; } img = GL3.draw({ w, h, R, t, sx: sx * (1 + this.sq * .5), sy: sy * (1 - this.sq * .35), sag: b.sag, wob: b.wob, dent: Math.max(0, this.sq) * 1.9, pt: [Math.max(-.7, Math.min(.7, this.px / R)), Math.max(-.7, Math.min(.7, this.py / R))], ox: (cx - w / 2) / R, oy: (cy - h / 2) / R, sats, skin, li: b.li, lk: [this.ax, this.ay] }); }
    if (img) { c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, w, h); } else {
      if (!flat && st) { flat = true; sat(false); }
      const P = this.p.map((q, i) => { const a = i / this.n * Math.PI * 2, r = R * (this.rad(a) + q.d); return [cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r * sy]; });
      c.beginPath();
      P.forEach((q, i) => { const z = P[(i + 1) % P.length], mx = (q[0] + z[0]) / 2, my = (q[1] + z[1]) / 2; i ? c.quadraticCurveTo(q[0], q[1], mx, my) : c.moveTo(mx, my); });
      c.quadraticCurveTo(P[0][0], P[0][1], (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); c.closePath();
      c.fillStyle = this.color; c.fill();
      if (this.color === OR) {
        c.save(); c.clip();
        const g = c.createRadialGradient(cx - R * s * .4, cy - R * s * .55, R * s * .05, cx, cy, R * s * 1.5);
        g.addColorStop(0, 'rgba(255,190,140,.55)'); g.addColorStop(.42, 'rgba(255,120,60,0)'); g.addColorStop(1, 'rgba(150,30,0,.5)');
        c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
      }
    }
    sat(true);
    if (this.held > .01) { c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = this.o.ring || BONE; c.beginPath(); c.arc(w / 2, h / 2, R * 1.27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.held); c.stroke(); }
  }
  kill() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); }
}

/* Lets a <button> with a canvas inside act as a press-and-hold. Keyboard and screen readers just press it. */
function holdable(btn, dot, fire, early) {
  let id = null, t0 = 0;
  const at = e => { const b = btn.getBoundingClientRect(); return [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2]; };
  dot.o.hold = () => { id = null; fire(); };
  btn.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; t0 = performance.now(); dot.fired = false; try { btn.setPointerCapture(id); } catch { } dot.press(...at(e)); buzz(8); tone('press'); });
  btn.addEventListener('pointermove', e => { if (e.pointerId === id) dot.drag(...at(e)); });
  const up = e => { if (id === null) return; id = null; dot.lift(); if (e.type === 'pointerup' && early) early(performance.now() - t0); };
  btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
  btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('click', e => { if (e.detail === 0) fire(); });
}

/* ---------- Badge artwork: each milestone is drawn from dots ---------- */
const GA = Math.PI * (3 - Math.sqrt(5));
function badgePts(kind, n) { // points in a -1..1 box: [x, y, r, hot]
  const P = [], ring = (k, R, r, off = 0, hot) => { for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 - Math.PI / 2 + off; P.push([Math.cos(a) * R, Math.sin(a) * R, r, hot]); } };
  if (kind === 'arrow') {
    const m = Math.min(n, 100) < 10 ? 2 : n < 25 ? 3 : n < 50 ? 4 : n < 100 ? 5 : 6, s = 1.5 / m;
    for (let j = 0; j < m; j++) for (let i = -m; i <= m; i++) { const x = -.62 + j * s * .72 + (m - Math.abs(i)) * (.62 / m), y = i * (.8 / m); if (x * x + y * y < 1.05) P.push([x, y, .4 / m + .025, j === m - 1]); }
  } else if (kind === 'ring') { ring(n, .74, n > 8 ? .12 : .19, 0, 1); P.push([0, 0, .26, 0]); ring(Math.max(6, n), .42, .045); }
  else if (kind === 'three') { const k = n > 7 ? 3 : n > 1 ? 2 : 1; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.0944; P.push([Math.cos(a) * .42, Math.sin(a) * .42, .27, 1]); } for (let j = 0; j < k; j++) ring(20 + j * 7, .82 + j * .1 - (k - 1) * .03, .032); }
  else if (kind === 'ring12') { for (let j = 0; j < 4; j++) ring(6 + j * 6, .28 + j * .2, .06, j * .2, j % 2 === 0); P.push([0, 0, .13, 1]); }
  else if (kind === 'two') { const k = n > 1 ? 2 : 1; P.push([-.34, 0, .36, 1], [.4, 0, .36, 0]); for (let j = 1; j <= k; j++) ring(22 + j * 6, .78 + (j - 1) * .17, .035); }
  else if (kind === 'edge') { ring(26, .62, .055); if (n > 1) ring(16, .38, .045); const k = n > 5 ? 3 : n > 1 ? 2 : 1; for (let i = 0; i < k; i++) { const a = -.7 - (i ? (i === 1 ? .75 : -.75) : 0); P.push([Math.cos(a) * .86, Math.sin(a) * .86, i ? .1 : .19, 1]); } }
  else if (kind === 'lines') { const rows = n > 5000 ? 9 : n > 1000 ? 7 : 5, g = 1.5 / rows; for (let y = 0; y < rows; y++) { const k = Math.round(12 * [1, .86, .95, .7, .9, .8, 1, .75, .5][y]); for (let x = 0; x < k; x++) P.push([-.8 + x * .145, -.7 + y * g, .05, y === rows - 1 && x === k - 1]); } P[P.length - 1][2] = .11; }
  else if (kind === 'drop') { for (let i = 0; i < 70; i++) { const r = Math.sqrt(i / 70) * .62, a = i * GA, y = Math.sin(a) * r; P.push([Math.cos(a) * r * (1 + y * .55), y * .92 + .2 + Math.max(0, y) * .1, .055, y > .25]); } }
  else if (kind === 'back') { for (let i = 0; i < 30; i++) { if (i > 20 && i < 26) continue; const a = i / 30 * Math.PI * 2 - Math.PI / 2; P.push([Math.cos(a) * .7, Math.sin(a) * .7, .065, i <= 20]); } P.push([Math.cos(26.3 / 30 * Math.PI * 2 - Math.PI / 2) * .7, Math.sin(26.3 / 30 * Math.PI * 2 - Math.PI / 2) * .7, .17, 1]); }
  else if (kind === 'env') { for (let x = 0; x < 11; x++) for (let y = 0; y < 8; y++) { const e = !x || !y || x === 10 || y === 7, f = Math.abs(y - (5 - Math.abs(x - 5)) * .9) < .5; if (e || f) P.push([-.8 + x * .16, -.55 + y * .157, .05, f && !e]); } }
  else if (kind === 'sun') { for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; for (let k = 0; k < 3; k++) P.push([Math.cos(a) * (.55 + k * .17), Math.sin(a) * (.55 + k * .17) + .3, .05 - k * .008, 0]); } for (let i = 0; i < 90; i++) { const r = Math.sqrt(i / 90) * .38, a = i * GA; if (Math.sin(a) * r <= .02) P.push([Math.cos(a) * r, Math.sin(a) * r + .3, .05, 1]); } for (let i = 0; i < 13; i++) P.push([-.9 + i * .15, .45, .04, 0]); }
  else if (n === 1) P.push([0, 0, .5, 1]);
  else if (n === 3) P.push([-.6, 0, .23, 1], [0, 0, .23, 1], [.6, 0, .23, 1]);
  else if (n < 9) { ring(n - 1, .62, .2, 0, 1); P.push([0, 0, .2, 1]); }
  else { n = Math.min(n, 400); const r = Math.min(.17, .8 / Math.sqrt(n)); for (let i = 0; i < n; i++) { const q = Math.sqrt((i + .5) / n) * .92, a = i * GA; P.push([Math.cos(a) * q, Math.sin(a) * q, r * .92, i < n * .62]); } }
  return P;
}
const markArt = m => badgePts(m[5] || (m[3] === 'run' ? 'ring' : ''), m[4]);
function badgeSVG(m, got, share) { // locked ones fill in as you get closer
  const P = markArt(m), k = Math.floor(P.length * share);
  return `<svg class="bdg${got ? ' got' : ''}" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true">${P.map((p, i) => `<circle cx="${p[0].toFixed(3)}" cy="${p[1].toFixed(3)}" r="${p[2].toFixed(3)}" class="${got ? (p[3] ? 'h' : 'b') : i < k ? 'p' : 'o'}"/>`).join('')}</svg>`;
}

/* ---------- Full-screen particles ---------- */
const FX = {
  L: [], on: false,
  init() { this.cv = document.getElementById('fx'); this.c = this.cv.getContext('2d'); },
  fit() { const q = Math.min(devicePixelRatio || 1, 2); this.w = innerWidth; this.h = innerHeight; this.cv.width = this.w * q; this.cv.height = this.h * q; this.c.setTransform(q, 0, 0, q, 0, 0); },
  burst(x, y, n = 90, cols = [OR, OR, BONE], pow = 1) {
    if (RM.matches) return; this.fit();
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (2 + Math.random() * 11) * pow; this.L.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3 * pow, r: 1.5 + Math.random() * 7, c: cols[i % cols.length], life: 1, d: .008 + Math.random() * .012 }); }
    this.run();
  },
  run() { if (this.on) return; this.on = true; let l = 0; const s = t => { const f = Math.min(2, l ? (t - l) / 16.7 : 1); l = t; const { c, w, h } = this; c.clearRect(0, 0, w, h); this.L = this.L.filter(p => (p.life -= p.d * f) > 0); for (const p of this.L) { p.vy += .22 * f; p.vx *= Math.pow(.985, f); p.x += p.vx * f; p.y += p.vy * f; if (p.y > h - p.r && p.vy > 0) { p.vy *= -.5; p.y = h - p.r; } c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r * Math.min(1, p.life * 2), 0, 7); c.fill(); } c.globalAlpha = 1; if (this.L.length) requestAnimationFrame(s); else { this.on = false; c.clearRect(0, 0, w, h); } }; requestAnimationFrame(s); }
};

/* A milestone flying together out of loose dots. */
function assemble(cv, m, ink) {
  const c = cv.getContext('2d'), b = cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2), w = b.width, h = b.height, S = Math.min(w, h) * .44;
  cv.width = w * q; cv.height = h * q; c.setTransform(q, 0, 0, q, 0, 0);
  const P = markArt(m).map((p, i, A) => { const a = Math.random() * 6.28, d = 1.2 + Math.random() * 1.6; return { p, x: Math.cos(a) * d, y: Math.sin(a) * d, w: i / A.length * .55 }; });
  const t0 = performance.now(), out = t => { const s = 1.4; t--; return t * t * ((s + 1) * t + s) + 1; };
  const step = now => {
    if (!cv.isConnected) return; const T = RM.matches ? 9 : (now - t0) / 1000; c.clearRect(0, 0, w, h);
    for (const o of P) { const u = Math.max(0, Math.min(1, (T - o.w) / .8)), e = out(u), idle = u === 1 && !RM.matches ? Math.sin(T * 1.6 + o.p[0] * 3 + o.p[1] * 2) * .012 : 0; c.fillStyle = o.p[3] ? OR : ink; c.globalAlpha = Math.min(1, .15 + u * 2); c.beginPath(); c.arc(w / 2 + (o.x + (o.p[0] - o.x) * e) * S, h / 2 + (o.y + (o.p[1] - o.y) * e + idle) * S, o.p[2] * S, 0, 7); c.fill(); }
    if (!RM.matches) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Sound and touch, made on the spot ---------- */
let AC = null, coinN = 0;
function unlockAudio() { try { if (S.sound) { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } } catch { } }
function tone(k) {
  try {
    if (!S.sound) return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const go = (f, at, len, vol, type = 'sine', to) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); to && o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .02); };
    ({
      press: () => go(150, 0, .9, .05, 'sine', 320), tick: () => go(190, 0, .12, .12, 'triangle', 120), go: () => { go(262, 0, .3, .1, 'triangle'); go(523, .08, .5, .1); },
      tap: () => go(380 + Math.random() * 90, 0, .07, .04), pop: () => go(300 + Math.random() * 260, 0, .11, .07, 'sine', 700), coin: () => { const n = coinN++ % 8; go(523 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][n] / 12), 0, .16, .045); }, step: () => { go(330, 0, .14, .05); go(440, .06, .2, .05); },
      done: () => [262, 330, 392, 523].forEach((f, i) => go(f, i * .09, .7, .07)), mile: () => [196, 262, 330, 392, 523, 659].forEach((f, i) => go(f, i * .1, 1.2, .06)),
      in: () => { go(174, 0, 4, .045, 'sine', 262); go(131, 0, 4.2, .03, 'sine', 196); go(87, 0, 4.4, .04); }, out: () => { go(262, 0, 5.8, .045, 'sine', 174); go(196, 0, 5.8, .03, 'sine', 131); go(87, 0, 6, .04); }
    })[k]();
  } catch { }
}
/* Android vibrates. iPhones don't let web pages vibrate, but a hidden switch gives the same small tick the system uses. */
let tapSw = null;
function buzz(p) {
  try {
    if (!S.haptic) return; if (navigator.vibrate) return void navigator.vibrate(p); if (!iOS) return;
    if (!tapSw) { tapSw = document.createElement('label'); tapSw.setAttribute('aria-hidden', 'true'); tapSw.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'; tapSw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(tapSw); }
    const A = Array.isArray(p) ? p : [p]; let t = 0; A.forEach((ms, i) => { if (i % 2 === 0) t ? setTimeout(() => tapSw.click(), t) : tapSw.click(); t += ms; });
  } catch { }
}
