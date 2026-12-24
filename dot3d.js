/* The creature in 3D: one small WebGL renderer, shared by every copy on screen.
   A soft body with a face, drawn with ray marching. Hands and feet melt into it.
   If a phone can't keep up it drops detail, then falls back to the flat dot in dot.js. */

const SKINS = [['Signal', 0], ['Clay', 3], ['Bone', 7], ['Print', 14], ['Ink', 30], ['Ember', 60], ['Chrome', 100]];

const GL3 = {
  q: 1.5, off: false, n: 0, sum: 0, was: 0, quiet: 0, settled: false,
  init() {
    this.cv = document.createElement('canvas');
    const g = this.g = this.cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!g || !g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT).precision) { this.off = true; return; }
    this.cv.addEventListener('webglcontextlost', () => this.off = true);
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    try {
      const p = this.p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0);
      this.u = {}; for (const n of ['ext', 't', 'sc', 'sag', 'wob', 'dent', 'pt', 'off', 'sat', 'm', 'li', 'px', 'lk', 'wash', 'lit', 'daze', 'look', 'fa', 'fb', 'fc', 'bd']) this.u[n] = g.getUniformLocation(p, n);
    } catch (e) { console.warn(e); this.off = true; }
  },
  /* o: w, h (css px), R, t, sx, sy, sag, wob, dent, pt, ox, oy, sats [[x,y,z,r]], skin, li */
  draw(o) {
    if (!this.cv) this.init(); if (this.off) return null;
    const { g, u, cv } = this, q = Math.min(devicePixelRatio || 1, this.q), W = Math.max(2, Math.round(o.w * q)), H = Math.max(2, Math.round(o.h * q));
    if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W, Math.round(Math.min(innerWidth, 480) * q)); cv.height = Math.max(cv.height, H, Math.round(Math.min(innerHeight * .6, 520) * q)); } g.viewport(0, cv.height - H, W, H); g.enable(g.SCISSOR_TEST); g.scissor(0, cv.height - H, W, H); this.W = W; this.H = H; /* surfaces only grow, so opening a screen never rebuilds them */
    const s = new Float32Array(28); (o.sats || []).slice(0, 7).forEach((v, i) => s.set(v, i * 4));
    g.uniform2f(u.ext, o.w / 2 / o.R, o.h / 2 / o.R); g.uniform1f(u.t, o.t); g.uniform2f(u.sc, o.sx, o.sy); g.uniform1f(u.sag, o.sag); g.uniform1f(u.wob, o.wob); g.uniform1f(u.dent, o.dent); g.uniform2f(u.pt, o.pt[0], o.pt[1]); g.uniform2f(u.off, o.ox, o.oy); g.uniform4fv(u.sat, s); g.uniform1i(u.m, o.skin | 0); g.uniform1f(u.li, o.li); { const F = o.face; g.uniform1f(u.fc, F ? 1 : 0); g.uniform1f(u.wash, o.wash || 0); g.uniform1f(u.lit, o.lit || 0); g.uniform1f(u.daze, o.daze || 0); g.uniform2f(u.look, (o.look || [0, 0])[0], (o.look || [0, .03])[1]); if (F) { g.uniform3f(u.fa, F[0], F[1], F[3]); g.uniform3f(u.fb, F[4], F[5], F[2]); } } g.uniform2f(u.lk, (o.lk || [0, 0])[0], (o.lk || [0, 0])[1]); g.uniform1f(u.px, 1 / (o.R * q));
    /* the smallest ball that holds the body and limbs, so empty space costs nothing */
    let B = 1.24 * Math.max(o.sx, o.sy) + .08; for (let i = 0; i < 7; i++) if (s[i * 4 + 3]) B = Math.max(B, Math.hypot(s[i * 4] - o.ox, s[i * 4 + 1] - o.oy, s[i * 4 + 2]) + s[i * 4 + 3] + .1); g.uniform1f(u.bd, B);
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); return cv;
  },
  /* Aims for a full-speed screen. Every 45 frames, if they're running long, drop a little sharpness and see whether that helped.
     If it didn't, the 3D isn't what's slow, so put it back. What works is remembered for next time. */
  pace(ms, now) {
    if (this.hold || this.settled || now < this.quiet || ms > 140) return; this.sum += ms; if (++this.n < 45) return; const avg = this.sum / this.n, Q = [1.5, 1.2, 1, .8, .65], i = Math.max(0, Q.indexOf(this.q)); this.n = this.sum = 0;
    if (this.was) { if (avg > this.was * .93) { if (avg < 40) { this.q = Q[Math.max(0, i - 1)]; this.settled = true; return this.keep(); } } this.was = 0; }
    if (avg <= 20.5) return this.keep(); if (i < Q.length - 1) { this.was = avg; this.q = Q[i + 1]; } else { this.settled = true; if (avg > 48) this.off = true; this.keep(); }
  },
  keep() { try { localStorage.setItem('mntl-q', this.q); } catch { } },
  start() { try { const q = +localStorage.getItem('mntl-q'); if ([1.5, 1.2, 1, .8, .65].includes(q)) this.q = q; } catch { } }
};

const FRAG = `precision highp float;
varying vec2 v;uniform vec2 ext,sc,pt,off,lk;uniform float t,sag,wob,dent,li,px,wash,lit,daze;uniform vec2 look;uniform vec3 fa,fb;uniform vec4 sat[7];uniform int m;uniform float fc,bd;
float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float map(vec3 p){
  vec3 q=p;q.xy-=off;q/=vec3(sc,(sc.x+sc.y)*.5);q.xz/=1.+sag*.62*q.y;q.y*=1.+sag*.18*q.y;
  float n=sin(q.x*2.1+t*1.3)*sin(q.y*2.3-t*1.1+1.)*sin(q.z*2.2+t*.9+2.)+.45*sin(q.x*3.1-t*1.7+q.y*2.2);
  float d=length(q)-1.-n*wob*2.4;
  vec3 e=p-vec3(pt,-.96);d+=dent*exp(-dot(e,e)*4.2);
  d*=.82*min(sc.x,sc.y);
  for(int i=0;i<7;i++){if(sat[i].w>0.)d=sm(d,length(p-sat[i].xyz)-sat[i].w,.24);}
  return d;}
vec3 obj(vec3 p){vec3 q=p;q.xy-=off;q/=vec3(sc,(sc.x+sc.y)*.5);q.xz/=1.+sag*.62*q.y;q.y*=1.+sag*.18*q.y;return q;}
float ln(float d,float w){return smoothstep(w,w*.55,d);}
void face(inout vec3 c,vec3 p){
  vec3 q=obj(p);float l=length(q);if(l<.8||l>1.2||q.z>0.)return;
  float a=atan(q.x,-q.z)-look.x,b=asin(clamp(q.y/l,-1.,1.))-look.y;bool dk=(m==4||m==5);vec3 ink=dk?vec3(.80,.74,.64):vec3(.0062,.0048,.004);
  float s=a<0.?-1.:1.,x=(abs(a)-.30),es=fa.z*1.0;
  c=mix(c,c*vec3(1.05,.42,.34)+vec3(.10,.004,.004),fb.y*.55*(1.-wash)*smoothstep(.13,.0,length(vec2(abs(a)-.50,(b-.13)*1.25))));
  vec2 d=vec2(x*s*s,b)/(vec2(.090,.130)*es);d.x=x/(.090*es);float e=length(d),bl=fa.x;
  float lid=-1.25+2.25*bl+fb.x*d.x*.75,mk=smoothstep(1.07,.93,e)*smoothstep(-.07,.07,d.y-lid);if(bl>.93)mk=0.;
  vec3 ec=ink;if(!dk)ec=mix(ink,vec3(.085,.022,.008),smoothstep(-.1,1.1,d.y));
  vec2 hd=vec2(a-s*.30,b)/(vec2(.090,.130)*es);
  if(daze>0.){float r=length(hd),an=atan(hd.y,hd.x);ec=mix(ec,vec3(.85,.80,.70),smoothstep(.12,.0,abs(fract(r*1.6-an/6.2832-t*.6)-.5)-.12)*step(r,.98));}
  else{vec3 hl=dk?vec3(.02):vec3(1.);ec=mix(ec,hl,smoothstep(.38,.27,length(hd-vec2(-.28,-.40)))*.96);ec=mix(ec,hl,smoothstep(.19,.10,length(hd-vec2(.30,.38)))*.55);}
  c=mix(c,c*.62,smoothstep(1.35,.95,e)*(1.-mk)*.35*step(bl,.93));c=mix(c,ec,mk);
  float u=x/.098,cu=(fa.y>.3?-.052:.034)*(1.-u*u);c=mix(c,ink,smoothstep(.84,.95,bl)*ln(abs(b-cu-(fa.y>.3?.02:.0)),.021)*smoothstep(1.06,.9,abs(u)));
  float mw=.088+.012*fa.y,mx=a/mw,my=b-.205;float mc=fa.y*.050*(1.-mx*mx)-fa.y*.012;
  if(fb.z>.12){vec2 k=vec2(a/.074,(my-.006)/(.030+.062*fb.z));float r=length(k);if(k.y<0.)r=length(vec2(k.x,k.y*2.1));vec3 mo=mix(vec3(.05,.004,.003),vec3(.75,.06,.03),smoothstep(.25,.75,k.y));if(dk)mo=ink;c=mix(c,mo,smoothstep(1.08,.9,r));}
  else c=mix(c,ink,ln(abs(my-mc),.0185)*smoothstep(1.08,.92,abs(mx)));}
vec3 nor(vec3 p){vec2 e=vec2(.0035,-.0035);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float soft(vec3 r,vec3 L,float a,float b){vec3 A=normalize(cross(L,vec3(.25,1.,0.))),B=cross(A,L);float k=dot(r,L);if(k<.05)return 0.;vec2 s=abs(vec2(dot(r,A),dot(r,B)))/k;return smoothstep(a,a*.72,s.x)*smoothstep(b,b*.72,s.y);}
vec3 env(vec3 r){float y=-r.y;vec3 c=mix(vec3(.02,.018,.015),vec3(.06,.055,.048),smoothstep(-1.,-.1,y));c=mix(c,vec3(1.,.13,.02),smoothstep(-.16,-.04,y)*smoothstep(.16,.02,y));c=mix(c,vec3(.08,.075,.066),smoothstep(.06,.12,y));return mix(c,vec3(.86,.81,.72),smoothstep(.2,.95,y));}
void main(){
  vec2 uv=vec2(v.x*ext.x,-v.y*ext.y);vec2 du=uv-off;float b2=bd*bd-dot(du,du);if(b2<=0.){gl_FragColor=vec4(0.);return;}b2=sqrt(b2);
  vec3 ro=vec3(uv,-2.6);float z=max(0.,2.6-b2),md=9.,mz=z,ze=2.6+b2*.35;bool hit=false;
  for(int i=0;i<48;i++){float d=map(ro+vec3(0.,0.,z));if(d<md){md=d;mz=z;}if(d<.0022){hit=true;break;}z+=d;if(z>ze)break;}
  float al=hit?1.:1.-smoothstep(0.,px*1.7,md);if(al<=0.){gl_FragColor=vec4(0.);return;}
  vec3 p=ro+vec3(0.,0.,hit?z:mz),n=nor(p),V=vec3(0.,0.,-1.);if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);
  vec3 r=reflect(-V,n),L=normalize(vec3(-.52+lk.x*.42,-.72+lk.y*.36,-.62));
  float nl=dot(n,L),w=clamp(nl*.62+.38,0.,1.),f=pow(1.-clamp(dot(n,V),0.,1.),3.),key=soft(r,L,.34,.24),strip=soft(r,normalize(vec3(.9,.18-lk.y*.3,-.36+lk.x*.2)),.12,.55),up=clamp(n.y,0.,1.);
  float ao=clamp(.45+map(p+n*.16)*3.4,0.,1.);
  vec3 O=vec3(1.,.1022,.0137),c;
  if(m==1){float g=vn(p*34.)*.6+vn(p*80.)*.4;w=clamp(w+(g-.5)*.16,0.,1.);c=mix(vec3(.3,.018,.002),vec3(1.,.15,.034),smoothstep(.02,.85,w));c+=O*f*.25;}
  else if(m==2){c=mix(vec3(.3,.235,.17),vec3(.87,.81,.71),smoothstep(0.,.8,w));c+=vec3(1.)*key*.5+vec3(1.,.42,.2)*(strip*.35+f*up*.5);}
  else if(m==3){float l=clamp(w*1.12+key*.4-f*.15,0.,1.);float a=.5;vec2 s=mat2(cos(a),-sin(a),sin(a),cos(a))*uv/.092;vec2 k=fract(s)-.5;float R=sqrt(clamp(1.-l,0.,1.))*.74;float d=smoothstep(R+.07,R-.07,length(k));c=mix(vec3(1.,.13,.022),vec3(.0045,.0044,.004),d*step(.06,R));}
  else if(m==4){c=vec3(.007,.0066,.006)+vec3(.03,.028,.025)*w;c+=vec3(.93,.88,.8)*key*.75+O*(strip*.9+f*(.5+up)*1.1);}
  else if(m==5){float a=vn(p*2.6+vec3(0.,t*.16,0.)),b=vn(p*6.+a*2.-t*.1);float cr=abs(a*.65+b*.35-.5);float g=smoothstep(.075,.0,cr),gl=smoothstep(.24,.0,cr);c=mix(vec3(.05,.03,.022),vec3(.012,.009,.008),b)*(.4+w);c+=O*gl*.55+vec3(1.,.34,.07)*g*(1.15+.35*sin(t*1.4+a*9.));c+=O*f*.5+vec3(.9)*key*.06;}
  else if(m==6){c=env(r)*(.72+.28*w);c+=vec3(1.,.97,.9)*key*.9;c=mix(c,vec3(.9,.85,.76),f*.35);}
  else{c=mix(vec3(.3,.012,.001),O,smoothstep(.0,.62,w));c=mix(c,vec3(1.,.21,.055),smoothstep(.62,1.,w)*.85);c+=O*up*.1+vec3(1.,.27,.07)*f*(.28+up*.5);c+=vec3(1.,.93,.86)*(key*.62+strip*.2);}
  c*=mix(.6,1.,ao)*li;
  float lu=dot(c,vec3(.34,.52,.14));c=mix(c,vec3(lu*1.05+.055+.20*w)*vec3(1.03,.90,.80),wash*.9);
  float nv=clamp(dot(n,V),0.,1.);c=c*(1.+lit*.35)+vec3(1.,.30,.07)*lit*(.10+.42*f)+vec3(1.,.50,.18)*lit*.30*nv*nv;
  if(fc>.5)face(c,p);c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h31(vec3(gl_FragCoord.xy*.71,t))-.5)*.016;
  gl_FragColor=vec4(clamp(c,0.,1.)*al,al);}`;
GL3.start();
