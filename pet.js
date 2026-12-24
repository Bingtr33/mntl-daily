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
  ['tee', 'Tee', 'top', 'days', 0], ['hoodie', 'Hoodie', 'top', 'days', 3, 'Show up 3 days'], ['hoodie-sand', 'Sand hoodie', 'top', 'moves', 25, 'Make 25 moves'],
  ['sweatband', 'Sweatband', 'hat', 'moves', 3, 'Make 3 moves'], ['party', 'Party hat', 'hat', 'plays', 3, 'Win 3 challenges'], ['cap-bone', 'Bone cap', 'hat', 'days', 4, 'Show up 4 days'], ['flowers', 'Flower crown', 'hat', 'wins', 10, 'Note 10 good things'], ['propeller', 'Propeller cap', 'hat', 'keepy', 15, 'Score 15 in Keep it up'], ['beanie-ink', 'Ink beanie', 'hat', 'days', 10, 'Show up 10 days'], ['cap-signal', 'Signal cap', 'hat', 'days', 14, 'Show up 14 days'], ['halo', 'Halo', 'hat', 'breaths', 20, 'Breathe 20 times'], ['tophat', 'Top hat', 'hat', 'plays', 25, 'Win 25 challenges'], ['bucket-ink', 'Ink bucket', 'hat', 'moves', 40, 'Make 40 moves'],
  ['goggles', 'Snow goggles', 'eye', 'moves', 10, 'Make 10 moves'],
  ['scarf', 'Scarf', 'neck', 'days', 2, 'Show up 2 days'], ['bow', 'Bow tie', 'neck', 'wins', 5, 'Note 5 good things'], ['tie', 'Tie', 'neck', 'plays', 15, 'Win 15 challenges'], ['medal', 'Medal', 'neck', 'sweeps', 3, 'Sweep 3 days'], ['chain', 'Gold chain', 'neck', 'keepy', 40, 'Score 40 in Keep it up'],
  ['tee-ink', 'Ink tee', 'top', 'plays', 8, 'Win 8 challenges'], ['hoodie-signal', 'Signal hoodie', 'top', 'days', 21, 'Show up 21 days'],
  ['cup', 'Coffee', 'hand', 'days', 1, 'Show up once'], ['balloon', 'Balloon', 'hand', 'breaths', 3, 'Breathe 3 times'], ['flag', 'Flag', 'hand', 'sweeps', 1, 'Sweep a day'], ['dumbbell', 'Dumbbell', 'hand', 'moves', 15, 'Make 15 moves'],
  ['shoes', 'High-tops', 'feet', 'moves', 6, 'Make 6 moves'], ['board', 'Skateboard', 'feet', 'keepy', 25, 'Score 25 in Keep it up'], ['pal', 'Little full stop', 'pal', 'days', 12, 'Show up 12 days']
];
const SLOTS = ['hat', 'eye', 'neck', 'top', 'hand', 'feet', 'pal'], PROP = { cup: ['cup'], balloon: ['balloon'], flag: ['flag'], dumbbell: ['dumbbell'], shoes: ['shoe-l', 'shoe-r'], board: ['board'], pal: [] };
const isXmas = () => new Date().getMonth() === 11;
const kit = id => WEAR.find(w => w[0] === id);
const owns = w => w[3] === 'xmas' ? isXmas() || !!S.pet.santa : stats()[w[3]] >= w[4];
const SHEETS = {}, FRAMES = 13, ROWS = 129; /* id -> 13 angles, loaded only when needed */
/* The tailor: turns clothes smoothly between those angles. Each row of cloth is wrapped round the body and rotated, so logos glide and outlines stay sharp. */
const GLW = {
  off: false,
  init() {
    const cv = this.cv = document.createElement('canvas'), g = this.g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!g) return this.off = true;
    cv.addEventListener('webglcontextlost', () => { this.off = true; for (const k in SHEETS) delete SHEETS[k]; });
    const sh = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    try {
      const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;uniform mat3 M;void main(){v=a;gl_Position=vec4((M*vec3(a,1.)).xy,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D A,B,E;uniform float ia,t,al,am;uniform vec2 bd;
vec2 px2(vec4 c){return vec2(dot(c.xy,vec2(65280.,255.)),dot(c.zw,vec2(65280.,255.)))/65535.;}
vec2 ed(float c,float y){float r=y*129.-.5,f=floor(r);c=(c+.5)/13.;return mix(px2(texture2D(E,vec2(c,(clamp(f,0.,128.)+.5)/129.))),px2(texture2D(E,vec2(c,(clamp(f+1.,0.,128.)+.5)/129.))),r-f);}
vec4 at(sampler2D T,float x){return x<0.||x>1.?vec4(0.):texture2D(T,vec2(x,v.y));}
vec4 fin(vec4 c){ /* a hat's shadow falls on the head, never on the air beside it */
if(bd.y>0.&&c.a<.92&&max(c.r,max(c.g,c.b))<.07*c.a+.004){vec2 q=vec2(v.x*3.6-1.8,v.y*2.9-2.28);if(q.y>-.36){float d=length(q-vec2(0.,bd.x))-bd.y;c*=1.-smoothstep(-.03,.012,d);}}return c*al;}
void main(){if(t<=0.){gl_FragColor=fin(texture2D(A,v));return;}
vec2 a=ed(ia,v.y),b=ed(ia+1.,v.y),e=mix(a,b,t);float hw=max((e.y-e.x)*.5,.02),u=(v.x-(e.x+e.y)*.5)/hw,D=am/3.6/hw,xa,xb;
if(abs(u)<1.){float f=asin(u);xa=(a.x+a.y)*.5+(a.y-a.x)*.5*sin(f-t*D);xb=(b.x+b.y)*.5+(b.y-b.x)*.5*sin(f+(1.-t)*D);}else{xa=v.x+(u>0.?a.y-e.y:a.x-e.x);xb=v.x+(u>0.?b.y-e.y:b.x-e.x);}
gl_FragColor=fin(mix(at(A,xa),at(B,xb),t));}`)); g.linkProgram(p); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
      this.u = {}; for (const n of ['M', 'A', 'B', 'E', 'ia', 't', 'al', 'am', 'bd']) this.u[n] = g.getUniformLocation(p, n); g.uniform1i(this.u.A, 0); g.uniform1i(this.u.B, 1); g.uniform1i(this.u.E, 2); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    } catch (e) { console.warn(e); this.off = true; }
  },
  tex(src, w, h, near) { const { g } = this, t = g.createTexture(), f = near ? g.NEAREST : g.LINEAR; g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(k => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)); [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(k => g.texParameteri(g.TEXTURE_2D, k, f)); if (w) { g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, src); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); } else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); return t; },
  begin(w, h, q) { const { g, cv } = this, W = Math.round(w * q), H = Math.round(h * q); if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W, Math.round(Math.min(innerWidth, 480) * q)); cv.height = Math.max(cv.height, H, Math.round(Math.min(innerHeight * .6, 520) * q)); } g.viewport(0, cv.height - H, W, H); g.enable(g.SCISSOR_TEST); g.scissor(0, cv.height - H, W, H); this.W = W; this.H = H; g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); this.w = w; this.h = h; },
  put(s, p, X, Y, sx, sy, rot, y0, al, am, bd) {
    const { g, u, w, h } = this, i = Math.min(s.n - 1, Math.floor(p)), t = i === s.n - 1 ? 0 : p - i, C = Math.cos(rot), Z = Math.sin(rot), m = (x, y) => [X + C * sx * x - Z * sy * y, Y + Z * sx * x + C * sy * y], o = m(-1.8, y0), a = m(1.8, y0), b = m(-1.8, y0 + 2.9), nx = v => v / w * 2, ny = v => -v / h * 2;
    g.uniformMatrix3fv(u.M, false, [nx(a[0] - o[0]), ny(a[1] - o[1]), 0, nx(b[0] - o[0]), ny(b[1] - o[1]), 0, nx(o[0]) - 1, 1 + ny(o[1]), 1]); g.uniform1f(u.ia, i); g.uniform1f(u.t, t < .004 ? 0 : t); g.uniform1f(u.al, al); g.uniform1f(u.am, am); g.uniform2f(u.bd, bd ? bd[0] : 0, bd ? bd[1] : 0);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, s.f[i]); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, s.f[Math.min(s.n - 1, i + 1)]); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, s.e); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }
};
/* how far the front of each piece travels between angles, measured from the renders */
const TURN = { cap: .079, felt: .079, santa: .069, wire: .075, shades: .075, aviator: .075, tee: .063, hoodie: .063, 'hoodie-sand': .063, 'tee-ink': .063, 'hoodie-signal': .063, 'cap-bone': .079, 'cap-signal': .079, halo: .046, party: .034, tophat: .055, scarf: .078, chain: .072, tie: .072, medal: .062, bow: .074 };
let EDGE; const rest = () => new Promise(r => setTimeout(r, 0));
async function loadSheet(id, s) {
  try {
    if (!GLW.g && !GLW.off) GLW.init(); const gl = !GLW.off, file = `fit-${id}.webp`; let im; /* decoded in the background, then handed over a piece at a time so nothing stutters */
    if (window.createImageBitmap) im = await createImageBitmap(await (await fetch(file)).blob()); else { im = new Image(); im.src = file; await im.decode(); }
    if (gl) { EDGE ||= fetch('fit-edges.bin').then(r => r.arrayBuffer()); const n = FRAMES * ROWS * 4, src = new Uint8Array(await EDGE, WEAR.findIndex(w => w[0] === id) * n, n), t = new Uint8Array(n); for (let f = 0; f < FRAMES; f++) for (let r = 0; r < ROWS; r++) for (let k = 0; k < 4; k++) t[(r * FRAMES + f) * 4 + k] = src[(f * ROWS + r) * 4 + k]; s.e = GLW.tex(t, FRAMES, ROWS, 1); }
    const rows = im.height / im.width > .6 ? 4 : 2, N = rows === 4 ? 13 : 7, w = im.width / 4, h = im.height / rows; s.n = N;
    for (let i = 0; i < N; i++) { const x = i % 4 * w, y = (i >> 2) * h; let b; if (im.close) b = await createImageBitmap(im, x, y, w, h); else { b = document.createElement('canvas'); b.width = w; b.height = h; b.getContext('2d').drawImage(im, -x, -y); } if (gl) { s.f.push(GLW.tex(b)); b.close && b.close(); } else s.f.push(b); await rest(); }
    im.close && im.close(); s.gl = gl; s.at = performance.now(); s.ok = true; if (RM.matches) { s.at = -1e4; DOTS.forEach(d => d.draw()); }
    const all = Object.keys(SHEETS); if (all.length > 7) { const k = all.find(k => k !== id && !Object.values(S.pet).includes(k) && SHEETS[k].ok && !SHEETS[k].prop); if (k) { const o = SHEETS[k]; o.f.forEach(b => o.gl ? GLW.g.deleteTexture(b) : b.close && b.close()); delete SHEETS[k]; } }
  } catch (e) { EDGE = null; setTimeout(() => delete SHEETS[id], 4000); }
}
function sheetOf(id) { if (!id) return null; let s = SHEETS[id]; if (!s) { s = SHEETS[id] = { f: [], ok: false }; loadSheet(id, s); } return s.ok ? s : null; }
/* Dress it. L: [[id, {cx, cy, R, sx, sy, yaw (-1..1), rot, lift}]…], back to front */
function dress(c, w, h, q, L) {
  const D = L.map(([id, u]) => [id, u, sheetOf(id)]).filter(x => x[2]); if (!D.length) return; const gl = !GLW.off && D.every(x => x[2].gl); if (gl) GLW.begin(w, h, q);
  for (const [id, u, s] of D) { const p = Math.max(0, Math.min(1, (u.yaw + 1) / 2)) * (s.n - 1), y0 = /top|neck/.test(kit(id)[2]) ? -1.48 : -2.28, a = Math.min(1, (performance.now() - s.at) / 180), Y = u.cy + (u.lift || 0);
    if (gl) GLW.put(s, p, u.cx, Y, u.R * u.sx, u.R * u.sy, u.rot || 0, y0, a, (TURN[id] || .073) * 12 / (s.n - 1), u.body && [(u.body[0] - Y) / (u.R * u.sy), u.body[1] / u.R]); else if (!s.gl) { c.save(); c.translate(u.cx, Y); c.rotate(u.rot || 0); c.scale(u.R * u.sx, u.R * u.sy); c.globalAlpha = a; c.drawImage(s.f[Math.round(p)], -1.8, y0, 3.6, 2.9); c.restore(); } }
  if (gl) c.drawImage(GLW.cv, 0, 0, GLW.W, GLW.H, 0, 0, w, h);
}
/* ---------- Things it holds, stands on, or that tag along ---------- */
function propOf(n) { let s = SHEETS['@' + n]; if (!s) { s = SHEETS['@' + n] = { ok: false, prop: 1 }; (async () => { try { if (window.createImageBitmap) s.im = await createImageBitmap(await (await fetch(`fit-${n}.webp`)).blob()); else { s.im = new Image(); s.im.src = `fit-${n}.webp`; await s.im.decode(); } s.at = performance.now(); s.ok = true; if (RM.matches) { s.at = -1e4; DOTS.forEach(d => d.draw()); } } catch { setTimeout(() => delete SHEETS['@' + n], 4000); } })(); } return s.ok ? s : null; }
/* Draws one, u px per unit, centred at x, y. ax, ay: which point of the picture sits there. */
function prop(c, n, x, y, u, rot = 0, ax = 0, ay = 0, skew = 0) { const s = propOf(n); if (!s) return; c.save(); c.translate(x, y); c.rotate(rot); if (skew) c.transform(1, skew, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.globalAlpha = Math.min(1, (performance.now() - s.at) / 180); c.drawImage(s.im, (-1.1 - ax) * u, (-1.1 - ay) * u, 2.2 * u, 2.2 * u); c.restore(); }
/* e: {cx, cy, R, sx, sy, hand: [x, y], feet: [[x, y], [x, y]], ground} */
function behind(c, d, W, e) {
  const { R } = e, t = d.t, dt = Math.min(.05, d.dt || .016);
  if (W.feet === 'board') prop(c, 'board', e.cx, e.feet[0][1] + R * .20, R * 1.02, d.lean || 0);
  if (W.hand === 'balloon') {
    const b = d.bal ||= { x: .22, y: -1.2, vx: 0, vy: 0 }, gx = (/straw|felt|bucket/.test(W.hat || '') ? .42 : .24) + Math.sin(t * .8) * .10, gy = (W.top ? -1.66 : -1.22) + Math.sin(t * 1.1) * .04, mv = d.ohx == null ? 0 : (e.hand[0] - d.ohx) / R, mvy = d.ohy == null ? 0 : (e.hand[1] - d.ohy) / R; d.ohx = e.hand[0]; d.ohy = e.hand[1];
    if (!d.o.still) { b.x -= mv * .8; b.y -= mvy * .8; const n = 2; for (let i = 0; i < n; i++) { b.vx += ((gx - b.x) * 22 - b.vx * 2.6) * dt / n; b.vy += ((gy - b.y) * 26 - b.vy * 3) * dt / n; b.x += b.vx * dt / n; b.y += b.vy * dt / n; } }
    const X = e.hand[0] + b.x * R, Y = e.hand[1] + b.y * R, a = Math.atan2(b.x - .1, 1.3) * .7 + b.vx * .10; b.px = X; b.py = Y; b.r = R * .36;
    const kx = X - Math.sin(a) * .70 * R * .5, ky = Y + Math.cos(a) * .70 * R * .5; c.strokeStyle = d.ink; c.globalAlpha = .55; c.lineWidth = Math.max(1, R * .012); c.beginPath(); c.moveTo(e.hand[0], e.hand[1]); c.bezierCurveTo(e.hand[0] + R * .06, e.hand[1] - R * .3, kx - R * (.10 + b.vx * .06), ky + R * .35, kx, ky); c.stroke(); c.globalAlpha = 1; prop(c, 'balloon', X, Y, R * .5, a);
  }
  if (W.pal) {
    const k = Math.abs(Math.sin(t * 1.55 + .8)), up = k * (d.joy > .3 ? .42 : .13) * R, sq = Math.pow(1 - k, 4) * .16, r = R * .175, x = e.cx * .35 + (d.w / 2) * .65 - R * 1.52, y = e.ground - r - up; c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, e.ground + r * .1, r * (1 - up / R), r * .16, 0, 0, 7); c.fill();
    c.save(); c.translate(x, y); c.scale(1 + sq, 1 - sq); const g = c.createRadialGradient(-r * .35, -r * .45, r * .05, 0, 0, r * 1.05); g.addColorStop(0, '#fffaf0'); g.addColorStop(.45, '#e3dacb'); g.addColorStop(1, '#a2937e'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    const lx = d.lx * r * .22, ly = d.ly * r * .18, o = Math.max(.12, 1 - Math.sin(Math.min(1, d.blink) * Math.PI)); c.fillStyle = '#14100e'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * r * .30 + lx, r * .02 + ly, r * .105, r * .155 * o, 0, 0, 7); c.fill(); } c.strokeStyle = '#14100e'; c.lineWidth = r * .07; c.lineCap = 'round'; c.beginPath(); c.arc(lx, r * .20 + ly, r * .13, .3, 2.84); c.stroke(); c.restore();
  }
}
function infront(c, d, W, e) {
  const { R } = e, t = d.t, [hx, hy] = e.hand;
  if (W.feet === 'shoes') { prop(c, 'shoe-l', e.feet[0][0], e.feet[0][1] + R * .02, R * .37, 0, 0, .10); prop(c, 'shoe-r', e.feet[1][0], e.feet[1][1] + R * .02, R * .37, 0, 0, .10); }
  if (W.hand === 'cup') { const a = Math.sin(t * 1.3) * .05; c.strokeStyle = d.ink; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = (t * .28 + i / 3) % 1, x = hx + R * (.02 + (i - 1) * .07), y = hy - R * (.34 + u * .36); c.globalAlpha = Math.sin(u * Math.PI) * .28; c.lineWidth = R * .022; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + R * .06, y - R * .06, x - R * .06, y - R * .12, x + R * .02, y - R * .18); c.stroke(); } c.globalAlpha = 1; prop(c, 'cup', hx + R * .03, hy - R * .02, R * .42, a); }
  if (W.hand === 'dumbbell') prop(c, 'dumbbell', hx + R * .02, hy, R * .42, Math.sin(t * 2.2) * .06);
  if (W.hand === 'flag') prop(c, 'flag', hx, hy, R * .74, .10 + Math.sin(t * 1.9) * .07 + (d.joy > .2 ? Math.sin(t * 9) * .12 : 0), -.72, .45, Math.sin(t * 3.1) * .035);
  if (W.hat === 'propeller' && sheetOf('propeller')) {
    const f = d.fit || [0, 1], q = R * f[1], lf = d.hatLift || 0, r0 = d.hatRot || 0, lx0 = .29 * q * e.sx * Math.sin(d.lx * .42), ly0 = -1.55 * q * e.sy, O0 = d.hatO || [e.cx, e.cy + lf], x = O0[0] + Math.cos(r0) * lx0 - Math.sin(r0) * ly0, y = O0[1] + Math.sin(r0) * lx0 + Math.cos(r0) * ly0, len = q * .56, fast = Math.min(1, Math.abs(d.spv) / 24);
    for (let g = fast > .25 ? 3 : 0; g >= 0; g--) { c.globalAlpha = g ? .22 * fast : 1 - fast * .45; for (const h of [0, Math.PI]) { const A = d.spin + h - g * .28, C = Math.cos(A), Z = Math.sin(A); c.fillStyle = h ? '#EDE8DF' : '#FF5A1F'; c.beginPath(); for (let i = 0; i <= 20; i++) { const s = i <= 10 ? i / 10 : (20 - i) / 10, v = (i <= 10 ? 1 : -1) * Math.sin(Math.pow(s, .8) * Math.PI) * .13 * len, u = s * len, px = x + (u * C - v * Z), py = y + (u * Z + v * C) * .30 - (i <= 10 ? R * .012 : 0); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = R * .008; if (!g) c.stroke(); } } c.globalAlpha = 1; c.fillStyle = '#1a1917'; c.beginPath(); c.arc(x, y, R * .04, 0, 7); c.fill();
  }
}
function putOn(id) { const w = kit(id); S.pet[w[2]] = S.pet[w[2]] === id ? '' : id; if (id === 'santa') S.pet.santa = 1; save(); }

let THUMB;
/* How close each piece is: [how many so far, how many needed]. */
const near = w => [Math.min(w[4], stats()[w[3]] || 0), w[4]];
function wardrobe() {
  if (!THUMB) { THUMB = new Image(); THUMB.onload = () => THUMB.ok = true; THUMB.src = 'fit-thumbs.webp'; }
  let tab1 = 'hat'; const T = [['hat', 'Hats'], ['eye', 'Glasses'], ['neck', 'Neck'], ['top', 'Clothes'], ['more', 'Extras'], ['skin', 'Finish']], inTab = w => tab1 === 'more' ? ['hand', 'feet', 'pal'].includes(w[2]) : w[2] === tab1, fresh = S.pet.fresh || [];
  const L = layer(`<div class="flow wdr"><header><button class="ib" data-a="close" aria-label="Close">${X}</button><b class="ttl">${esc(pn())}<small>${WEAR.filter(owns).length} of ${WEAR.length} collected</small></b><button class="ib" id="wsh" aria-label="Share a photo">${ICON('M12 15V4M8 8l4-4 4 4M5 13v7h14v-7')}</button></header><button class="wst" id="wst" aria-label="Poke ${esc(pn())}"><canvas></canvas></button><div class="wac"><button class="btn q sm" id="wmix">Mix it up</button><button class="btn q sm" id="wply">Keep it up</button><button class="btn t sm" id="wclr">Clear</button></div><div class="wsb"><div class="fl wtb">${T.map(t => `<button class="chip" data-s="${t[0]}" aria-pressed="${t[0] === tab1}">${t[1]}${WEAR.some(w => fresh.includes(w[0]) && (t[0] === 'more' ? ['hand', 'feet', 'pal'].includes(w[2]) : w[2] === t[0])) ? '<i class="nw"></i>' : ''}</button>`).join('')}</div><div class="wg" id="wg"></div></div></div>`, { cls: 'full', at: [innerWidth / 2, innerHeight * .4], label: 'Wardrobe', gone: () => { d.kill(); clearInterval(mx); } });
  const d = new Dot($('.wst canvas', L), { r: .235, cy: .62, live: 1, alive: 1 }); boopable($('#wst', L), d); let mx = 0; const g = $('#wg', L);
  const mark = () => $$('button', g).forEach(x => x.setAttribute('aria-pressed', x.dataset.k ? +x.dataset.k === (S.skin || 0) : S.pet[kit(x.dataset.w)[2]] === x.dataset.w));
  const show = () => {
    if (tab1 === 'skin') { g.innerHTML = SKINS.map((k, i) => `<button data-k="${i}" class="${k[1] > stats().days ? 'no' : ''}" aria-pressed="${(S.skin || 0) === i}"><canvas></canvas><b>${k[0]}</b><small>${k[1] > stats().days ? `Show up ${k[1]} days` : 'Yours'}</small></button>`).join(''); $$('canvas', g).forEach((c, i) => skinStill(c, i)); return; }
    const all = WEAR.filter(inTab), key = w => owns(w) ? 0 : 1 - near(w)[0] / near(w)[1]; all.sort((a, b) => key(a) - key(b));
    g.innerHTML = all.map((w, i) => { const o = owns(w), [n, m] = near(w); return `<button data-w="${w[0]}" class="${o ? '' : 'no'}" style="--i:${Math.min(i, 9)}" aria-pressed="${S.pet[w[2]] === w[0]}"><canvas width="220" height="176"></canvas>${o && fresh.includes(w[0]) ? '<em>New</em>' : ''}<b>${w[1]}</b><small>${o ? 'Yours' : w[5]}</small>${!o && m > 1 && w[3] !== 'xmas' ? `<u><i style="width:${Math.max(4, n / m * 100)}%"></i></u><small class="of">${n} of ${m}</small>` : ''}</button>`; }).join('');
    S.pet.fresh = (S.pet.fresh || []).filter(id => !inTab(kit(id))); save();
    const go = () => { if (!g.isConnected) return; if (!THUMB.ok) return setTimeout(go, 80); $$('[data-w]', g).forEach(b => { const n = WEAR.findIndex(w => w[0] === b.dataset.w); $('canvas', b).getContext('2d').drawImage(THUMB, n % 7 * 220, (n / 7 | 0) * 176, 220, 176, 0, 0, 220, 176); }); }; go();
  };
  $('.wtb', L).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; tab1 = b.dataset.s; $$('.wtb .chip', L).forEach(x => x.setAttribute('aria-pressed', x === b)); { const tb = $('.wtb', L), A = tb.getBoundingClientRect(), B = b.getBoundingClientRect(); tb.scrollBy({ left: B.left + B.width / 2 - A.left - A.width / 2, behavior: RM.matches ? 'auto' : 'smooth' }); } const n = $('.nw', b); n && n.remove(); tone('tick'); buzz(6); show(); g.scrollTop = 0; };
  g.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('no')) { b.classList.remove('nod'); void b.offsetWidth; b.classList.add('nod'); buzz([15, 40, 15]); d.shy(); return; } if (b.dataset.k) wear(+b.dataset.k); else putOn(b.dataset.w); mark(); tone('pop'); buzz([12, 30, 16]); d.dressed(); };
  /* A quick run through random outfits, slowing to a stop on one. */
  $('#wmix', L).onclick = () => { clearTimeout(mx); let n = 0; const own = s => WEAR.filter(w => w[2] === s && owns(w)).map(w => w[0]), roll = () => { SLOTS.forEach(s => { const o = own(s), p = { hat: .95, eye: .5, neck: .5, top: .6, hand: .6, feet: .6, pal: .7 }[s]; S.pet[s] = o.length && Math.random() < p ? o[Math.random() * o.length | 0] : ''; }); const k = SKINS.map((x, i) => i).filter(i => SKINS[i][1] <= stats().days); S.skin = Math.random() < .5 ? 0 : k[Math.random() * k.length | 0]; mark(); tone('tick'); buzz(8); d.poke(.6); if (++n < 7) mx = setTimeout(roll, 90 + n * n * 9); else { save(); d.dressed(); tone('done'); buzz([20, 40, 40]); } }; roll(); };
  $('#wclr', L).onclick = () => { SLOTS.forEach(s => S.pet[s] = ''); save(); mark(); tone('pop'); buzz(14); d.poke(1); };
  $('#wply', L).onclick = () => keepUp(); $('#wsh', L).onclick = () => sharePet(); show();
}

/* ---------- Keep it up: head the ball, don't let it drop ---------- */
function keepUp() {
  const best = () => S.pet.best || 0, next = () => WEAR.filter(w => w[3] === 'keepy' && w[4] > best()).sort((a, b) => a[4] - b[4])[0], hint = () => next() ? `${next()[4]} gets you the ${next()[1].toLowerCase()}` : 'You’ve won everything. Showing off now.'; let dead = false, on = false, over = false, n = 0, W, H, hx, tx, hv = 0, b, l = 0, sk = 0;
  const L = layer(`<div class="ku"><button class="ib kx" data-a="close" aria-label="Close">${X}</button><b class="kn" id="kn">0</b><p class="kb" id="kb">${best() ? `Best ${best()}` : 'Keep it up'}</p><canvas id="kc"></canvas><canvas id="kd"></canvas><p class="kh" id="kh">Slide to move. Head the ball.<br>${hint()}</p><div class="act" id="ka" hidden><button class="btn big" id="kg">Again</button><button class="btn t" id="kq">Done</button></div></div>`, { cls: 'full ink', label: 'Keep it up', gone: () => { dead = true; d.kill(); } });
  const box = $('.ku', L), kc = $('#kc', L), kd = $('#kd', L), c = kc.getContext('2d'), d = new Dot(kd, { r: .235, cy: .62, live: 1, glow: false, shadow: 'rgba(0,0,0,.5)' }), q = Math.min(devicePixelRatio || 1, 2);
  const fit = () => { W = box.clientWidth; H = box.clientHeight; kc.width = W * q; kc.height = H * q; }, serve = () => { n = 0; over = false; on = false; b = { x: W / 2, y: H * .33, vx: 0, vy: 0, a: 0, r: Math.min(30, W * .075) }; $('#kn', L).textContent = 0; $('#ka', L).hidden = true; $('#kh', L).hidden = false; $('#kh', L).innerHTML = `Slide to move. Head the ball.<br>${hint()}`; d.mood(3, 1); d.washTo = 0; setTimeout(() => { if (!on && !over) { on = true; b.vx = (Math.random() - .5) * 60; } }, 1500); };
  const start = () => { if (!on && !over) { on = true; b.vx = (Math.random() - .5) * 60; } };
  fit(); hx = tx = W / 2; serve(); box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; tx = e.clientX - box.getBoundingClientRect().left; start(); }); box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !e.buttons) return; tx = e.clientX - box.getBoundingClientRect().left; }); L.addEventListener('keydown', e => { const k = { ArrowLeft: -70, ArrowRight: 70 }[e.key]; if (k) { tx = clamp(tx + k, 40, W - 40); start(); e.preventDefault(); } });
  const end = () => { over = true; on = false; const top = n > best(); if (top) { S.pet.best = n; save(); } $('#kb', L).textContent = top && n ? 'New best' : `Best ${best()}`; $('#kh', L).innerHTML = hint(); $('#ka', L).hidden = false; if (top && n > 2) { FX.burst(W / 2, H * .3, 80); d.mood(4, 1); d.hop(.13); d.joy = 2; tone('mile'); buzz([30, 50, 60]); } else { d.mood(2, 1); d.poke(1); tone('step'); buzz([20, 60, 20]); } };
  const f = t => {
    if (dead) return; requestAnimationFrame(f); const dt = Math.min(.034, l ? (t - l) / 1000 : .016); l = t; if (document.hidden) return; const R = d.R * d.grow * ((d.fit && d.fit[3]) || 1) * .98, k = 1 - Math.pow(.0000008, dt), ox = hx; tx = clamp(tx, R * .7, W - R * .7); hx += (tx - hx) * k; hv += ((hx - ox) / dt - hv) * .3; kd.style.transform = `translateX(${hx - W / 2}px)`; d.rotv += clamp(hv, -900, 900) * .000006; const hy = kd.offsetTop + d.cy - R * .12;
    if (on) for (let i = 0; i < 2; i++) { const e = dt / 2; b.vy += (1050 + Math.min(n, 60) * 13) * e; b.x += b.vx * e; b.y += b.vy * e; b.a += b.vx * e / b.r; if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .8; buzz(6); } if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .8; buzz(6); } const X1 = b.x - hx, Y1 = b.y - hy, D = Math.hypot(X1, Y1); if (b.vy > 0 && Y1 < R * .35 && D < R * 1.18 + b.r) { const nx = X1 / D; b.y = hy + Y1 / D * (R * 1.18 + b.r); b.vy = -(690 + Math.min(n, 60) * 5); b.vx = clamp(b.vx * .35 + nx * 320 + hv * .14, -380, 380); n++; const kn = $('#kn', L); kn.textContent = n; kn.classList.remove('up'); void kn.offsetWidth; kn.classList.add('up'); if (n === 1) $('#kh', L).hidden = true; d.sv += .05; d.hatv -= .02; d.joy = Math.max(d.joy, .4); coinN = Math.min(14, n % 15); tone('coin'); buzz(14); sk = 1; } if (b.y > H + b.r * 2) { end(); break; } }
    d.next = 9; d.gx = clamp((b.x - hx) / 130, -1, 1); d.gy = clamp((b.y - hy) / 260, -1, .3); sk = Math.max(0, sk - dt * 5); c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, W, H); if (over) return; const { x, y, r } = b; c.save(); c.translate(x, y); c.scale(1 + sk * .12, 1 - sk * .12); const g = c.createRadialGradient(-r * .35, -r * .45, r * .05, 0, 0, r * 1.05); g.addColorStop(0, '#fffaf0'); g.addColorStop(.5, '#e6decf'); g.addColorStop(1, '#94866f'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.save(); c.clip(); c.rotate(b.a * .5); c.fillStyle = '#0E0E0D'; c.font = `${r * .62}px Anton, Impact, sans-serif`; c.textAlign = 'center'; const w = c.measureText('MNTL.').width, m = c.measureText('MNTL').width; c.textAlign = 'left'; c.fillText('MNTL', -w / 2, r * .24); c.fillStyle = '#FF5A1F'; c.fillText('.', -w / 2 + m, r * .24); c.restore(); c.restore();
  };
  requestAnimationFrame(f); $('#kg', L).onclick = () => { tone('tick'); serve(); }; $('#kq', L).onclick = () => { const p = prizes(); close(() => p.length && celebrate(p)); };
}
/* A clean portrait for sharing. Nothing personal in it. */
async function sharePet() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); g.fillStyle = INK; g.fillRect(0, 0, 1080, 1350); try { await document.fonts.load('100px Anton'); } catch { }
  const box = document.createElement('canvas'); box.style.cssText = 'position:fixed;left:-2000px;top:0;width:540px;height:560px'; document.body.append(box); const d = new Dot(box, { r: .27, cy: .6, live: 1, still: 1 }); d.wash = 0; await new Promise(r => setTimeout(r, 60)); d.draw(); g.drawImage(box, 0, 60, 1080, 1120); d.kill(); box.remove();
  g.fillStyle = BONE; g.textAlign = 'center'; g.font = '110px Anton, Impact, sans-serif'; g.fillText(pn().toUpperCase().slice(0, 14), 540, 1200); g.font = '44px Anton, Impact, sans-serif'; g.fillText('MNTL. DAILY', 540, 1290); c.toBlob(b => saveFile('MNTL Daily.png', b, 'image/png', true), 'image/png');
}
/* A quick look at how it's going. */
function petSheet() {
  const p = petNow(), s = stats(), L = sheet(esc(pn()), `<canvas class="dp"></canvas><p class="mu ctr1">${petLine(p) || `${STAGES[p.i][1]}. ${p.v === 1 && s.act.has(today()) ? 'Bright as anything today.' : 'Waiting for you today.'}`}</p><div class="grp"><div class="gr1 col"><span><b>${STAGES[p.i][1]}</b><small>${p.next ? `${p.left} more ${p.left === 1 ? 'thing' : 'things'} until ${p.next[1].toLowerCase()}` : 'Fully grown. Still growing.'}</small></span><div class="bar"><i style="width:${Math.max(3, p.t * 100)}%"></i></div></div><label class="gr1"><span>Name</span><input id="pnm" maxlength="14" value="${esc(S.pet.name)}" placeholder="Dot"></label></div><button class="btn big" data-a="s-ward">Open the wardrobe</button><button class="btn q big" data-a="s-keep">Play Keep it up</button><p class="fine">Everything you do feeds it. It fades when it’s been on its own for a few days, and comes back the second you do something.</p>`, { gone: () => { d.kill(); } }), d = new Dot($('.dp', L), { r: .26, cy: .6, live: 1, alive: 1 }); $('#pnm', L).onchange = e => { S.pet.name = e.target.value.trim(); save(); };
}
/* Soft light when a hold finishes. One slow bloom, never a strobe. */
function bloom(x, y) { const b = document.createElement('i'); b.className = 'bloom'; b.style.left = x + 'px'; b.style.top = y + 'px'; document.body.append(b); setTimeout(() => b.remove(), 1000); }
/* Shake the phone and it goes dizzy. */
let shook = 0; addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const g = Math.hypot(a.x, a.y, a.z), n = Date.now(); if (g > 24 && n - shook > 2600 && hero && !LAY.length) { shook = n; hero.dizzy(); } }, { passive: true });
/* It's pleased for you. After a rough day it just sits with you instead. */
function cheer(cv, shadow, skin, soft) { if (!cv) return; const d = new Dot(cv, { r: .25, cy: .62, live: 1, alive: 1, glow: !skin, shadow: shadow || 'rgba(0,0,0,.35)', ...(skin == null ? {} : { skin }) }); d.scale = .5; d.washTo = 0; d.mood(soft ? 2 : 4, 1); if (!soft) d.joy = 1.6; (soft ? [] : [120, 620, 1150]).forEach((t, i) => setTimeout(() => { if (!d.dead) { d.hop(.15 - i * .035); d.joy = 1.2; } }, t)); cv.onpointerdown = () => { d.boop(); tone('pop'); buzz([8, 30, 12]); }; return d; }
