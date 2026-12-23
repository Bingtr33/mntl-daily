/* The creature's body: MNTL.'s full stop, alive. It breathes, looks about, blinks, squashes, droops and jumps.
   Also: the badge artwork and the full-screen particle bursts, which are all made of the same dot. */

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const OR = '#FF5A1F', INK = '#0E0E0D', BONE = '#EDE8DF';

/* How each mood moves and looks. sag: heavier at the bottom. wide: squash. wob: edge ripple. hop: bounce. li: light.
   f: [eyelids 0 open to 1 shut, mouth -1 sad to 1 happy, mouth open, eye size, sad lid tilt, cheeks] */
const BODY = [
  { sag: .3, wide: .14, wob: .010, sp: .5, hop: 0, sz: .95, li: .8, f: [.36, -.75, 0, .96, .55, .1] },
  { sag: .1, wide: .2, wob: .009, sp: .55, hop: 0, sz: .95, li: .9, f: [.42, -.2, 0, .94, .2, .1] },
  { sag: 0, wide: 0, wob: .010, sp: .9, hop: .012, sz: 1, li: 1, f: [.04, .45, 0, 1, 0, .35] },
  { sag: -.02, wide: -.02, wob: .014, sp: 1.4, hop: .05, sz: 1.02, li: 1.04, f: [0, .85, .1, 1.06, 0, .7] },
  { sag: -.05, wide: -.05, wob: .020, sp: 2.1, hop: .12, sz: 1.04, li: 1.08, f: [0, 1, .85, 1.12, 0, 1] }
];
/* Where it looks and where the light sits: towards a mouse, or with the tilt of the phone. */
const LOOK = { x: 0, y: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { LOOK.x = e.clientX / innerWidth * 2 - 1; LOOK.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
let tilt0 = null;
function onTilt(e) { if (e.gamma == null) return; if (!tilt0) tilt0 = [e.beta, e.gamma]; tilt0[0] += (e.beta - tilt0[0]) * .01; tilt0[1] += (e.gamma - tilt0[1]) * .01; LOOK.x = Math.max(-1, Math.min(1, (e.gamma - tilt0[1]) / 22)); LOOK.y = Math.max(-1, Math.min(1, (e.beta - tilt0[0]) / 22)); }
if (!(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission)) addEventListener('deviceorientation', onTilt, { passive: true });
const askTilt = () => { try { if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then(r => r === 'granted' && addEventListener('deviceorientation', onTilt, { passive: true })).catch(() => { }); if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => { }); } catch { } };

let LASTWASH = 0;
/* How each hat sits: [how far up, size, how far the face drops to make room] */
const FIT = { cap: [.40, .97, .10], beanie: [.16, .99, .06], bucket: [.42, .97, .10], santa: [.2, .98, .05], straw: [.34, .97, .08], felt: [.34, .97, .08], phones: [0, 1, 0], crown: [.1, 1, 0] };
/* Tall hats: the whole thing scales down a little so the hat always fits. */
const TALL = { santa: .8, bucket: .93, straw: .93, felt: .92, cap: .97, beanie: .97, crown: .92 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

class Dot {
  /* o: {r: radius as a share of the box, cy: height of its middle, live: wear clothes and show its real size and colour, hold: fn, dur: seconds to hold, wear: override, still} */
  constructor(cv, o = {}) {
    this.cv = cv; this.o = o; this.c = cv.getContext('2d');
    this.b = { ...BODY[2], f: [...BODY[2].f] }; this.to = BODY[2]; this.m = 2;
    this.scale = this.scaleTo = 1; this.ease = .08; this.held = 0; this.down = false; this.px = this.py = this.tx = this.ty = 0;
    this.t = Math.random() * 9; this.last = 0; this.dead = false; this.rip = [];
    this.sq = this.sv = this.glow = this.flash = 0; this.lx = this.ly = this.gx = this.gy = 0; this.next = 3 + Math.random() * 3; this.hopv = this.hopy = 0; this.hatv = this.haty = this.rot = this.rotv = 0;
    this.blinkIn = 1 + Math.random() * 3; this.blink = 0; this.joy = 0; this.daze = 0; this.idle = 0; this.stroke = 0; this.wave = 0; this.hb = 0;
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(cv);
    this.io = new IntersectionObserver(e => { this.vis = e[0].isIntersecting; this.vis && this.kick(); }); this.io.observe(cv);
    const p = o.live && typeof petNow === 'function' ? petNow() : null; this.pet = p; this.wash = p ? LASTWASH : 0; this.washTo = p ? 1 - p.v : 0; this.grow = p ? p.size : 1; this.stage = p ? p.i : o.stage ?? 2;
    if (p) { if (p.v < .3) this.mood(0, 1); else if (p.v < .7) this.mood(1, 1); if (LASTWASH - this.washTo > .15) { this.revive = 1; setTimeout(() => { if (!this.dead) { this.hop(.13); this.joy = 2.2; tone('done'); buzz([12, 40, 20, 40, 30]); } }, 500); } }
    this.vis = true; this.size(); this.kick();
  }
  size() {
    const b = this.cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2.5); if (!b.width) return;
    this.w = b.width; this.h = b.height; this.cv.width = b.width * q; this.cv.height = b.height * q; this.c.setTransform(q, 0, 0, q, 0, 0); this.R = Math.min(this.w, this.h) * (this.o.r || .3); if (RM.matches || this.o.still) this.draw();
  }
  mood(i, quiet) { this.m = i; this.to = BODY[i]; if (!quiet) this.poke(.5); }
  poke(f = 1) { this.sv += .022 * f; this.rotv += (Math.random() - .5) * .03 * f; this.kick(); }
  hop(v = .06) { this.hopv += v; this.sv -= v * .35; this.kick(); }
  boop() { this.idle = 0; this.poke(1.5); this.hop(.07); this.blink = 1; this.joy = Math.max(this.joy, .8); if (this.stage > 1) this.wave = 1.2; }
  dressed() { this.idle = 0; this.haty = -.5; this.hatv = 0; this.joy = 1.8; this.hop(.09); this.wave = 1.4; this.kick(); }
  shy() { this.rotv += .06; this.blink = 1; this.gx = -.8; this.next = 1.4; this.kick(); }
  dizzy() { this.idle = 0; this.daze = 2.4; this.poke(3); this.hop(.1); tone('pop'); buzz([20, 30, 20, 30, 20, 30, 30]); }
  press(x, y) { this.down = true; this.idle = 0; this.px = x; this.py = y; this.x0 = x; this.y0 = y; this.far = 0; this.stroke = 0; this.hb = 0; this.rip.push(0); this.kick(); }
  drag(x, y) { this.far += Math.hypot(x - this.px, y - this.py); this.px = x; this.py = y; if (this.far > 90 && this.o.pat !== false && !this.stroke) this.stroke = 1; }
  lift() { if (!this.down) return; this.down = false; this.sv += .012; this.poke(1.4); if (this.stroke) this.joy = 1.4; this.stroke = 0; }
  kick() { if (!this.raf && !this.dead) { if (!this.busy) this.last = 0; this.raf = requestAnimationFrame(t => this.step(t)); } }
  step(now) {
    this.raf = 0; this.busy = true; if (this.dead || !this.cv.isConnected) return this.kill(); if (!this.vis || document.hidden) return void (this.busy = false);
    const dtRaw = this.last ? now - this.last : 16, dt = Math.min(.034, dtRaw / 1000), f = dt * 60; this.last = now; GL3.pace(dtRaw);
    for (const k in this.to) if (k !== 'f') this.b[k] += (this.to[k] - this.b[k]) * .07 * f; this.to.f.forEach((v, i) => this.b.f[i] += (v - this.b.f[i]) * .1 * f);
    this.t += dt * this.b.sp; this.scale += (this.scaleTo - this.scale) * this.ease * f; this.idle += dt;
    /* holding: it swells, lights up and trembles, and the phone hums along */
    if (this.o.hold && this.down && !this.stroke) {
      const D = this.o.dur || .95; this.held = Math.min(1, this.held + dt / D); this.hb -= dt; if (this.hb <= 0) { buzz(Math.round(8 + this.held * 20)); this.hb = D > 3 ? .6 - .35 * this.held : .15 - .08 * this.held; }
      if (this.held === 1 && !this.fired) { this.fired = true; this.down = false; this.flash = 1; this.joy = 2; this.hop(.12); const b = this.cv.getBoundingClientRect(); bloom(b.left + b.width / 2, b.top + (this.cy || b.height / 2)); buzz([35, 40, 60]); this.o.hold(); }
    } else if (this.held) this.held = Math.max(0, this.held - dt * 2.6);
    if (this.stroke) { this.hb -= dt; if (this.hb <= 0) { buzz(7); this.hb = .09; } this.joy = .5; }
    this.flash = Math.max(0, this.flash - dt * 1.3); this.joy = Math.max(0, this.joy - dt); this.daze = Math.max(0, this.daze - dt); this.wave = Math.max(0, this.wave - dt);
    this.wash += (this.washTo - this.wash) * (this.washTo < this.wash ? .022 : .03) * f; if (this.pet) LASTWASH = this.wash;
    /* squash, hop, tilt and hat are all little springs, stepped finely so they never blow up */
    const n = Math.max(1, Math.ceil(f / .5)), e = f / n; for (let j = 0; j < n; j++) { this.sv += ((this.down ? .15 : 0) - this.sq) * .075 * e; this.sv *= Math.pow(.9, e); this.sq += this.sv * e; const h0 = this.hopy; this.hopv += (-this.hopy * .09 - this.hopv * .13) * e; this.hopy = Math.max(-.06, this.hopy + this.hopv * e); this.rotv += (-this.rot * .06 - this.rotv * .09) * e; this.rot += this.rotv * e; this.hatv += (-(this.haty) * .11 - this.hatv * .16 + (this.hopy - h0) * -.5) * e; this.haty += this.hatv * e; }
    /* looking around */
    let wx = LOOK.x, wy = LOOK.y; if (this.down) { wx = clamp(this.px / this.R, -1, 1); wy = clamp(this.py / this.R, -1, 1); } else { this.next -= dt; if (this.next < 0) { this.next = 2 + Math.random() * 4; const r = Math.random(); if (r < .55) { this.gx = (Math.random() - .5) * 1.5; this.gy = (Math.random() - .5) * .8; } else { this.gx = this.gy = 0; } if (this.o.alive && r > .8 && this.m > 1) this.hop(.05); if (this.o.alive && r > .9 && this.stage > 1) this.wave = 1.1; } wx = clamp(wx + this.gx, -1, 1); wy = clamp(wy + this.gy, -1, 1); }
    this.lx += (wx - this.lx) * .09 * f; this.ly += (wy - this.ly) * .09 * f; this.glow += ((this.down ? 1 : 0) - this.glow) * .1 * f;
    this.blinkIn -= dt; if (this.blinkIn < 0) { this.blink = 1; this.blinkIn = Math.random() < .18 ? .22 : 1.8 + Math.random() * 3.6; } this.blink = Math.max(0, this.blink - dt * 6.5);
    const k = this.down ? .08 : 0; this.tx += (this.px * k - this.tx) * .12 * f; this.ty += (this.py * k - this.ty) * .12 * f; this.rip = this.rip.map(v => v + dt * 1.1).filter(v => v < 1);
    this.draw();
    /* a hop or poke during this step may already have asked for the next frame: never run two loops */
    if (!this.raf && !this.o.still && (!RM.matches || this.down || this.held || this.flash || Math.abs(this.scale - this.scaleTo) > .002)) this.raf = requestAnimationFrame(t => this.step(t)); this.busy = false;
  }
  /* what its face is doing right now */
  face() {
    const F = [...this.b.f], hr = new Date().getHours(), night = this.o.alive && this.o.live && (hr >= 22 || hr < 6) && this.idle > 9 && !this.held; this.asleep = night;
    if (this.wash > .3 && !this.joy) { F[0] = Math.max(F[0], .2 + this.wash * .32); F[1] = Math.min(F[1], .2 - this.wash * 1.1); F[4] = Math.max(F[4], this.wash * .7); }
    if (this.held && !this.o.calm) { F[0] *= 1 - this.held; F[1] = .5 + this.held * .5; F[2] = Math.max(F[2], this.held * .8); F[3] *= 1 + this.held * .16; F[5] = 1; }
    if (this.joy > 0) { const j = Math.min(1, this.joy * 2.5); F[1] += (1 - F[1]) * j; F[5] = Math.max(F[5], j); F[4] *= 1 - j; if (this.stroke || this.joy > 1.1) F[0] = Math.max(F[0], j); else F[2] = Math.max(F[2], .6 * j); }
    if (this.daze > 0) { F[2] = .7; F[1] = -.1; F[3] = 1.15; }
    const bl = Math.sin(Math.min(1, this.blink) * Math.PI); F[0] = clamp(Math.max(F[0], this.blink > 0 ? bl : 0, night ? 1 : 0), 0, 1); if (night) { F[1] = .15; F[2] = 0; } return F;
  }
  draw() {
    const { c, w, h, b, t } = this; if (!w) return; const o = this.o, W = o.wear || (o.live ? S.pet : {}), tall = TALL[W.hat] || 1, R = this.R * this.grow * tall, mid = h * (o.cy || .5) + this.R * this.grow * (1 - tall) * 1.05; c.clearRect(0, 0, w, h);
    const hop = Math.abs(Math.sin(t * 1.25)) * b.hop + this.hopy, land = b.hop ? Math.pow(1 - Math.abs(Math.sin(t * 1.25)), 3) * b.hop * .9 : 0, he = this.held * this.held * (3 - 2 * this.held), shake = this.held > .15 && !o.calm ? (Math.random() - .5) * this.held * R * .028 : 0;
    const s = this.scale * b.sz * (1 + Math.sin(t * .9) * .014) * (1 + he * .2 + this.flash * .06), cx = w / 2 + this.tx + this.lx * R * .05 + shake + (this.daze ? Math.sin(t * 9) * R * .05 : 0), cy = mid + this.ty + this.ly * R * .03 - hop * R + shake * .6 + (b.sag > 0 ? b.sag * R * .16 : 0);
    const sx = s * (1 + b.wide * .5 + land + this.sq * .5), sy = s * (1 - b.wide * .55 - land - this.sq * .35); this.cy = cy; const lit = clamp(he * .9 + this.flash + (this.revive && this.wash > .05 ? .25 : 0), 0, 1), skin = o.skin ?? (S.skin || 0), F = this.face();
    const fit = W.hat ? [...(FIT[W.hat] || [0, 1, 0])] : [0, 1, 0], tee = W.top === 'tee'; if (W.top) { fit[0] += fit[2] * .55; fit[2] *= .3; } const yaw = clamp(this.lx + (this.daze ? Math.sin(t * 7) : 0), -1, 1), pitch = clamp(this.ly, -1, 1);
    if (o.glow !== false) { const gr = Math.min(w / 2, cy, h - cy + R * .35), G = c.createRadialGradient(w / 2, cy, R * .5, w / 2, cy, Math.max(R * 1.05, Math.min(gr, R * (1.75 + lit * .6)))), k = ((skin === 2 || skin === 6 ? .1 : .19) * b.li + this.glow * .08) * (1 - this.wash * .85) + lit * .34; G.addColorStop(0, `rgba(255,${90 + lit * 60 | 0},${31 + lit * 40 | 0},${k})`); G.addColorStop(1, 'rgba(255,90,31,0)'); c.fillStyle = G; c.fillRect(0, 0, w, h); }
    if (o.shadow !== false) { c.fillStyle = o.shadow || 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(w / 2, mid + R * 1.17, R * .74 * sx * clamp(1 - hop * 1.6, .4, 1.1), R * .075, 0, 0, 7); c.fill(); }
    this.rip.forEach(v => { c.strokeStyle = '#FF5A1F'; c.globalAlpha = (1 - v) * .35; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R * s * (1.02 + v * .5), 0, 7); c.stroke(); c.globalAlpha = 1; });
    /* limbs grow in with each stage */
    const L = [], ox = (cx - w / 2) / R, oy = (cy - h / 2) / R, st = this.stage, sway = Math.sin(t * 2.2) * .02; if (st > 0) { const fr = .15 + Math.min(st, 4) * .012; L.push([ox - .37 * sx, oy + .9 * sy + Math.max(0, hop) * .35, -.22, fr], [ox + .37 * sx, oy + .9 * sy + Math.max(0, hop) * .35, -.22, fr]); }
    if (st > 1) { const wv = this.wave > 0 ? Math.sin(this.wave * 16) * .10 : 0, up = clamp(Math.max(this.joy > .9 ? 1 : 0, he), 0, 1), dr = this.wash * .16; if (W.top) { const ax = tee ? 1.1 : 1.24, ay = tee ? .5 : .6; L.push([ox - ax * sx, oy + ay * sy, -.24, tee ? .135 : .12], [ox + ax * sx, oy + ay * sy, -.24, tee ? .135 : .12]); } else L.push([ox - (.99 + up * .05) * sx, oy + (.24 - up * .52 + dr + sway) * sy, -.26, .145], [ox + (.99 + up * .05 + (this.wave > 0 ? .08 : 0)) * sx, oy + (.24 - Math.max(up * .52, this.wave > 0 ? .62 : 0) + dr - sway + wv) * sy, -.26, .145]); }
    const g = GL3.off ? null : GL3.draw({ w, h, R, t, sx, sy, sag: b.sag, wob: b.wob * (W.hat || W.top ? .5 : 1), dent: Math.max(0, this.sq) * (o.hold && this.held > .3 ? .6 : 1.7), pt: [clamp(this.px / R, -.7, .7), clamp(this.py / R, -.7, .7)], ox, oy, sats: L, skin, li: b.li, lk: [this.lx, this.ly], face: F, look: [yaw * .42, pitch * .13 + .03 + fit[2]], wash: this.wash, lit, daze: this.daze });
    if (g) { c.imageSmoothingQuality = 'high'; c.drawImage(g, 0, 0, w, h); } else this.flat(cx, cy + fit[2] * R, R, sx, sy, L, F, yaw, pitch, lit, skin);
    const U = { cx, cy, R, sx, sy, yaw, rot: this.rot * .6 }; if (W.top) drawWear(c, W.top, { ...U, cy: cy + (tee ? .07 : .02) * R * sy }); if (W.eye) drawWear(c, W.eye, { ...U, cy: cy + (pitch * .12 + fit[2]) * R * sy }); if (W.hat) drawWear(c, W.hat, { ...U, R: R * fit[1], rot: this.rot + this.lx * .03, lift: this.haty * R * .5 - fit[0] * R * sy - this.flash * R * .1 + (b.sag > 0 ? b.sag * R * .22 : 0) + this.sq * R * .1 });
    if (this.asleep) { c.fillStyle = getComputedStyle(this.cv).color; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const u = (t * .16 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI) * .7; c.font = `600 ${R * (.13 + u * .1)}px Inter, sans-serif`; c.fillText('z', cx + R * (.85 + u * .35 + Math.sin(u * 7) * .05), cy - R * (.7 + u * .8)); } c.globalAlpha = 1; }
  }
  /* the simple version, for phones that can't do the 3D one */
  flat(cx, cy, R, sx, sy, L, F, yaw, pitch, lit, skin) {
    const { c, w, h, wash } = this, mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), base = [[255, 90, 31], [224, 98, 58], [237, 232, 223], [255, 90, 31], [42, 40, 37], [122, 36, 8], [169, 162, 148]][skin], col = `rgb(${mix(mix(base, [201, 186, 172], wash * .85), [255, 170, 110], lit * .5)})`, dk = skin === 4 || skin === 5;
    c.fillStyle = col; L.forEach(l => { c.beginPath(); c.arc(w / 2 + l[0] * R, h / 2 + l[1] * R, l[3] * R, 0, 7); c.fill(); }); c.beginPath(); c.ellipse(cx, cy, R * sx, R * sy, 0, 0, 7); c.fill(); const g = c.createRadialGradient(cx - R * .4, cy - R * .55, R * .05, cx, cy, R * 1.5); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(60,10,0,.4)'); c.fillStyle = g; c.fill();
    const ey = cy + (.03 + pitch * .15) * R * sy, X = a => cx + Math.sin(a + yaw * .42) * R * sx; c.fillStyle = c.strokeStyle = dk ? '#EDE8DF' : '#120d0b'; c.lineWidth = R * .035; c.lineCap = 'round';
    [-1, 1].forEach(q => { const x = X(q * .3), rx = R * .085 * F[3] * sx, ry = R * .125 * F[3] * sy; if (F[0] > .86) { const u = F[1] > .3 ? -1 : 1; c.beginPath(); c.moveTo(x - rx, ey); c.quadraticCurveTo(x, ey + u * ry * .7, x + rx, ey); c.stroke(); return; } c.save(); c.beginPath(); c.rect(x - rx * 2, ey - ry + ry * 2 * F[0], rx * 4, ry * 3); c.clip(); c.beginPath(); c.ellipse(x, ey, rx, ry, 0, 0, 7); c.fill(); c.fillStyle = dk ? '#120d0b' : '#fff'; c.beginPath(); c.arc(x - rx * .3, ey - ry * .4, rx * .32, 0, 7); c.fill(); c.restore(); c.fillStyle = dk ? '#EDE8DF' : '#120d0b'; });
    const mx = X(0), my = ey + R * .2 * sy, mw = R * .09 * sx; if (F[2] > .15) { c.beginPath(); c.ellipse(mx, my + R * .02, mw * .8, R * .07 * F[2] * sy, 0, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(mx - mw, my); c.quadraticCurveTo(mx, my + F[1] * R * .11, mx + mw, my); c.stroke(); }
  }
  kill() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); }
}
/* Poke it, stroke it. */
function boopable(btn, dot) { let id = null, t0 = 0; const at = e => { const b = dot.cv.getBoundingClientRect(); return [e.clientX - b.left - b.width / 2, e.clientY - b.top - (dot.cy || b.height / 2)]; }; btn.addEventListener('pointerdown', e => { id = e.pointerId; t0 = performance.now(); dot.press(...at(e)); buzz(8); }); btn.addEventListener('pointermove', e => { if (e.pointerId === id) dot.drag(...at(e)); }); const up = e => { if (id === null) return; id = null; dot.lift(); if (performance.now() - t0 < 260) { dot.boop(); tone('pop'); buzz([8, 30, 12]); } }; btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('contextmenu', e => e.preventDefault()); btn.addEventListener('click', e => { if (e.detail === 0) dot.boop(); }); }

/* Lets a <button> with a canvas inside act as a press-and-hold. Keyboard and screen readers just press it. */
function holdable(btn, dot, fire, early) {
  let id = null, t0 = 0;
  const at = e => { const b = dot.cv.getBoundingClientRect(); return [e.clientX - b.left - b.width / 2, e.clientY - b.top - (dot.cy || b.height / 2)]; };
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
      press: () => { go(130, 0, 1, .06, 'sine', 392); go(196, .25, .75, .025, 'sine', 588); }, tick: () => go(190, 0, .12, .12, 'triangle', 120), go: () => { go(262, 0, .3, .1, 'triangle'); go(523, .08, .5, .1); },
      tap: () => go(380 + Math.random() * 90, 0, .07, .04), pop: () => go(300 + Math.random() * 260, 0, .11, .07, 'sine', 700), coin: () => { const n = coinN++ % 8; go(523 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][n] / 12), 0, .16, .045); }, step: () => { go(330, 0, .14, .05); go(440, .06, .2, .05); },
      done: () => [262, 330, 392, 523].forEach((f, i) => go(f, i * .09, .7, .07)), mile: () => [196, 262, 330, 392, 523, 659].forEach((f, i) => go(f, i * .1, 1.2, .06)),
      in: () => { go(174, 0, 3, .045, 'sine', 262); go(131, 0, 3.1, .03, 'sine', 196); go(87, 0, 3.2, .04); }, out: () => { go(262, 0, 4, .045, 'sine', 174); go(196, 0, 4, .03, 'sine', 131); go(87, 0, 4.1, .04); }
    })[k]();
  } catch { }
}
/* Android vibrates. iPhones don't let web pages vibrate, but a hidden switch gives the same small tick the system uses. */
let tapSw = null;
function buzz(p) {
  try {
    if (!S.haptic) return; if (APP) return APP.buzz(p); if (navigator.vibrate) return void navigator.vibrate(p); if (!iOS) return;
    if (!tapSw) { tapSw = document.createElement('label'); tapSw.setAttribute('aria-hidden', 'true'); tapSw.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'; tapSw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(tapSw); }
    const A = Array.isArray(p) ? p : [p]; let t = 0; A.forEach((ms, i) => { if (i % 2 === 0) t ? setTimeout(() => tapSw.click(), t) : tapSw.click(); t += ms; });
  } catch { }
}
