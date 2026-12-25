// Charlotte at night, from real streets and building outlines (OpenStreetMap). Three ways to be in it:
// over the city, in the Stingray, and standing outside a building.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const clean = s => esc(s).replace(/\s*[—–]\s*/g, ', ');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

/* ---------- small matrix kit ---------- */
const persp = (f, a, n, r) => { const t = 1 / Math.tan(f / 2), k = 1 / (n - r); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) * k, -1, 0, 0, 2 * r * n * k, 0]; };
const look = (e, t) => {
  let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]], l = Math.hypot(...z) || 1; z = z.map(v => v / l);
  let x = [-z[1], z[0], 0]; l = Math.hypot(...x) || 1; x = x.map(v => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
};
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

/* ---------- shaders ---------- */
const COMMON = `precision highp float;uniform vec3 eye;uniform float fogd;uniform vec4 car;uniform float beam;
vec3 sky(vec3 d){float h=max(d.z,0.);vec3 c=mix(vec3(.21,.135,.13),vec3(.05,.065,.14),smoothstep(0.,.2,h));return mix(c,vec3(.012,.018,.045),smoothstep(.12,.7,h));}
vec3 fog(vec3 c,vec3 p){vec3 d=p-eye;float l=length(d);return mix(sky(vec3(d.xy/l,.02)),c,exp(-pow(l/fogd,1.6)));}
float head(vec3 p){vec2 r=p.xy-car.xy;float f=dot(r,car.zw),s=dot(r,vec2(-car.w,car.z));return beam*smoothstep(1.,7.,f)*exp(-f*.026)*exp(-pow(abs(s)/(1.6+f*.17),2.))*exp(-p.z*.35);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
const BV = `attribute vec3 a;attribute vec4 b;uniform mat4 M;varying vec3 p;varying float u,s,h;varying vec3 n;void main(){p=a;u=b.x;float g=b.y;h=b.z;s=b.w;n=g>9.?vec3(0.,0.,1.):vec3(cos(g),sin(g),0.);gl_Position=M*vec4(a,1.);}`;
const BF = COMMON + `varying vec3 p;varying float u,s,h;varying vec3 n;uniform vec4 pick;
void main(){float tall=smoothstep(24.,70.,h);vec3 base=mix(vec3(.085,.075,.08),vec3(.05,.065,.10),tall)*(.7+.6*fract(s*7.3));vec3 c;float d=length(p-eye);
if(n.z>.5){vec2 rc=p.xy/7.,ri=floor(rc),rf=abs(fract(rc)-.5);float un=step(.80,hash(ri+s*31.))*step(max(rf.x,rf.y),.34);c=base*.8+vec3(.030,.034,.052)+.012*hash(floor(p.xy/1.5));c+=un*vec3(.05,.052,.062);c+=vec3(1.,.72,.40)*step(.965,hash(ri+s*77.))*exp(-dot(rf,rf)*22.)*.5;}
else{float side=.65+.35*dot(n.xy,normalize(vec2(-.6,-.8)));c=base*side*(1.+.8*exp(-p.z*.09));c+=vec3(.30,.17,.07)*exp(-p.z*.16)*.55;
 float fh=mix(3.2,3.9,tall),fw=mix(2.9,1.9,tall);vec2 g=vec2(u/fw,p.z/fh);vec2 id=floor(g),f=fract(g);float aa=clamp(d/900.,0.,1.);
 float glass=smoothstep(.1,.16,f.x)*smoothstep(.9,.84,f.x)*smoothstep(.22,.3,f.y)*smoothstep(.86,.78,f.y);
 float top=step(p.z,h-1.2)*step(.4,p.z);float rows=hash(vec2(id.y,s*91.));float r=hash(id+s*57.);
 float dens=mix(.24,.34,tall)+.22*step(.8,rows);float on=step(1.-dens,r);
 vec3 lamp=mix(vec3(1.,.68,.34),vec3(.86,.92,1.),step(.62,fract(r*13.7+s))*tall);
 vec3 lit=lamp*(.35+.9*fract(r*31.))*on;vec3 dead=vec3(.03,.045,.08)*side;
 vec3 w=mix(c,mix(dead,lit,on),glass*top);vec3 far=c*.8+lamp*dens*.24*top;c=mix(w,far,smoothstep(.35,1.,aa));
 if(h>85.)c+=vec3(.55,.62,.95)*smoothstep(5.,0.,h-p.z)*(.35+.65*fract(s*17.));}
c+=vec3(1.,.93,.78)*head(p)*.5;if(pick.w>0.){float q=length(p.xy-pick.xy);c=mix(c,c*1.7+vec3(.24,.15,.05),smoothstep(pick.w,pick.w*.4,q));}
gl_FragColor=vec4(fog(c,p),1.);}`;
const RV = `attribute vec3 a;attribute vec4 b;uniform mat4 M;uniform float wide;varying vec3 p;varying vec4 q;void main(){float w=b.z*.5;vec2 n=vec2(cos(b.w),sin(b.w));float s=sign(b.x);p=vec3(a.xy+n*s*(w+wide*(a.z<1.5?1.8:a.z<4.5?1.:.35)),0.);q=vec4(b.x*(1.+wide/w),b.y,b.z,a.z);gl_Position=M*vec4(p,1.);}`;
const RF = COMMON + `varying vec3 p;varying vec4 q;uniform float over;
void main(){float w=q.z*.5,x=q.x*w,k=q.w;float big=step(k,3.5);vec3 c=vec3(.042,.044,.054);float d=length(p-eye);
float e=abs(abs(x)-w+.45);c+=vec3(.42,.42,.4)*smoothstep(.16,.05,e)*(.35+big*.5)*exp(-d*.008);
float dash=step(.5,fract(q.y/9.));float twoway=step(k,4.5);c+=vec3(.75,.55,.2)*smoothstep(.13,.05,abs(x))*mix(dash,1.,step(k,3.5)*step(2.5,k))*twoway*.75*exp(-d*.01);
c+=vec3(.6)*smoothstep(.11,.04,abs(abs(x)-3.4))*dash*step(4.6,w)*exp(-d*.012)*.7;
float gap=mix(44.,30.,big),l=(fract(q.y/gap)-.5)*gap,sd=mod(floor(q.y/gap),2.)*2.-1.;vec2 o=vec2(x-sd*w,l);float pool=exp(-dot(o,o)*.0105);
vec3 warm=mix(vec3(1.,.60,.26),vec3(1.,.72,.42),big);c+=warm*pool*mix(.24,.34,big);
vec3 map=mix(vec3(.30,.19,.12),mix(vec3(.90,.55,.25),vec3(1.,.74,.42),step(k,1.5)),step(k,3.5));c=mix(c,map*.85,over*smoothstep(200.,900.,d));
c+=vec3(1.,.94,.8)*head(p)*.75;gl_FragColor=vec4(fog(c,p),1.);}`;
const GV = `attribute vec3 a;uniform mat4 M;varying vec3 p;varying float k;void main(){p=vec3(a.xy,0.);k=a.z;gl_Position=M*vec4(p,1.);}`;
const GF = COMMON + `varying vec3 p;varying float k;void main(){float n=hash(floor(p.xy/7.));vec3 c=vec3(.040,.046,.064)+n*.003;if(k>.5)c=vec3(.020,.052,.040)+n*.006;if(k>1.5)c=vec3(.025,.055,.11)+n*.012;c+=vec3(1.,.93,.78)*head(p)*.4;gl_FragColor=vec4(fog(c,p),1.);}`;
const SV = `attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,1.,1.);}`;
const SF = COMMON + `varying vec2 v;uniform vec3 X,Y,Z;void main(){vec3 d=normalize(X*v.x+Y*v.y+Z);vec3 c=sky(d);vec2 g=floor(d.xy/max(.12,d.z+.15)*190.);c+=vec3(.75,.82,1.)*step(.9975,hash(g))*smoothstep(.1,.45,d.z)*hash(g+3.)*.6;gl_FragColor=vec4(c,1.);}`;
const CV = `attribute vec3 a;attribute vec3 n;attribute vec3 m;uniform mat4 M;uniform vec4 at;uniform float spin,steer;varying vec3 p,N,m2,l;
void main(){vec3 q=a,nn=n;m2=m;l=a;if(m.y>.5){float s=m.y>1.5?1.:-1.;float r=m.z;vec2 o=q.xz-vec2(s*1.24,.345);float t=-spin;o=vec2(o.x*cos(t)-o.y*sin(t),o.x*sin(t)+o.y*cos(t));q.x=o.x+s*1.24;q.z=o.y+.345;if(s>0.){vec2 w=vec2(q.x-1.24,q.y-r);w=vec2(w.x*cos(steer)-w.y*sin(steer),w.x*sin(steer)+w.y*cos(steer));q.xy=w+vec2(1.24,r);}}
p=vec3(at.xy+vec2(q.x*at.z-q.y*at.w,q.x*at.w+q.y*at.z),q.z);N=vec3(nn.x*at.z-nn.y*at.w,nn.x*at.w+nn.y*at.z,nn.z);gl_Position=M*vec4(p,1.);}`;
const CF = COMMON + `varying vec3 p,N,m2,l;uniform float brake,roll;
void main(){vec3 n=normalize(N),v=normalize(eye-p);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float fr=pow(1.-max(dot(n,v),0.),4.);float k=m2.x;vec3 c;
vec3 env=sky(r)*1.6;float st=smoothstep(.86,.99,sin((p.x*.12+p.y*.1+r.x*2.+r.y*2.+roll*.05)*3.))*smoothstep(.1,.7,r.z);env+=vec3(1.,.72,.42)*st*.85;env+=vec3(.9,.6,.35)*smoothstep(.12,-.05,abs(r.z)-.02)*.22;
if(k<.5){c=vec3(.012,.026,.075)*(1.+1.3*max(n.z,0.))+env*(.26+.74*fr);}
else if(k<1.5){c=vec3(.006,.008,.012)+env*(.3+.7*fr);}
else if(k<2.5){c=vec3(.017)+env*.05;}
else if(k<3.5){c=vec3(.2,.205,.215)*(.4+.6*max(n.z,0.))+env*.95;}
else if(k<4.5){c=vec3(1.,.05,.03)*(.8+brake*1.3)+vec3(.35,.1,.05)*brake;}
else{c=vec3(1.,.95,.82)*1.5;}
gl_FragColor=vec4(fog(c,p),1.);}`;
const PV = `attribute vec3 a;attribute vec4 b;uniform mat4 M;uniform float t,px,fat;uniform vec3 eye;varying float k,y,g;void main(){float d=distance(a,eye);float w=clamp(d*.0032,.35,60.)*fat;vec2 s=normalize(vec2(-(a.y-eye.y),a.x-eye.x));vec3 q=a+vec3(s*b.x*w,b.y*clamp(d*.12,30.,1100.)*fat);k=b.z;y=b.y;g=b.x;gl_Position=M*vec4(q,1.);}`;
const PF = `precision highp float;varying float k,y,g;void main(){float i=1.-smoothstep(.0,1.,abs(g));vec3 c=mix(vec3(1.,.72,.38),vec3(.55,.75,1.),k);gl_FragColor=vec4(c*i*i*pow(1.-y,1.5)*.9,0.);}`;
const LV = `attribute vec3 a;uniform mat4 M;uniform float w;varying vec3 p;varying float x,u;void main(){float s=a.z>100.?1.:-1.;float an=a.z>100.?a.z-200.:a.z;p=vec3(a.xy+vec2(cos(an),sin(an))*s*w,0.);x=s;gl_Position=M*vec4(p,1.);}`;
const LF = COMMON + `varying vec3 p;varying float x;uniform float t;void main(){float e=smoothstep(1.,.55,abs(x));gl_FragColor=vec4(fog(vec3(.42,.68,1.)*1.15,p)*e,e);}`;

export class City {
  constructor(cv, { tv = false, calm = false } = {}) {
    this.cv = cv; this.tv = tv; this.calm = calm; const gl = this.gl = cv.getContext('webgl', { antialias: !tv, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl');
    this.u32 = gl.getExtension('OES_element_index_uint');
    this.P = {}; for (const [k, v, f] of [['b', BV, BF], ['r', RV, RF], ['g', GV, GF], ['s', SV, SF], ['c', CV, CF], ['p', PV, PF], ['l', LV, LF]]) this.P[k] = this.prog(v, f);
    this.cam = { x: 0, y: -300, z: 0, dist: 4200, yaw: -.5, pitch: .72 }; this.goal = { ...this.cam }; this.car = { x: 0, y: 0, a: 0, v: 0, steer: 0, spin: 0 }; this.mode = 'map'; this.keys = {}; this.scale = Math.min(devicePixelRatio || 1, tv ? 1 : 1.5); this.pick = null; this.slow = 0; this.time = 0;
    this.tick = this.tick.bind(this);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v.replace(/^/, 'precision highp float;')], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a };
  }
  buf(d, el) { const gl = this.gl, b = gl.createBuffer(), t = el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER; gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }

  async load(url) {
    const d = await (await fetch(url)).json(); const raw = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
    this.org = d.o; this.names = d.names; this.venues = d.v;
    const breathe = () => new Promise(r => setTimeout(r));
    await breathe(); this.roads(new Int32Array(raw(d.nx)), new Uint16Array(raw(d.rm)), new Int32Array(raw(d.rn))); await breathe();
    this.buildings(new Int32Array(raw(d.bh)), new Uint8Array(raw(d.bn)), new Int16Array(raw(d.bd))); await breathe(); this.ground(d.g); this.body();
    const near = this.nearest(-15, 20, 4); Object.assign(this.car, { x: near.x, y: near.y, a: near.a });
  }
  buildings(H, N, D) { // grouped in squares so only what is near gets drawn, towers always
    const S = 600, G = new Map(); let k = 0; this.blocks = []; this.solid = [];
    for (let i = 0; i < N.length; i++) {
      const n = N[i], h = H[i * 3 + 2] / 10; let x = H[i * 3], y = H[i * 3 + 1]; const P = [[x / 10, y / 10]]; for (let j = 1; j < n; j++) { x += D[k++]; y += D[k++]; P.push([x / 10, y / 10]); }
      let A = 0, cx = 0, cy = 0; for (let j = 0; j < n; j++) { const a = P[j], b = P[(j + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; cx += a[0]; cy += a[1]; } A /= 2; cx /= n; cy /= n; if (this.tv && A < 110) continue;
      if (h > 9) this.solid.push([cx, cy, h, Math.sqrt(A / Math.PI)]); const key = h > 45 ? 'tall' : Math.floor(cx / S) + ',' + Math.floor(cy / S); let g = G.get(key); if (!g) G.set(key, g = { v: [], i: [], x: 0, y: 0, c: 0, tall: key === 'tall' }); g.x += cx; g.y += cy; g.c++; const s = (i * .6180339) % 1; let u = 0;
      for (let j = 0; j < n; j++) { const a = P[j], b = P[(j + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(-(b[0] - a[0]), b[1] - a[1]), o = g.v.length / 7; g.v.push(a[0], a[1], 0, u, an, h, s, b[0], b[1], 0, u + L, an, h, s, b[0], b[1], h, u + L, an, h, s, a[0], a[1], h, u, an, h, s); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); u += L; }
      const o = g.v.length / 7; for (const p of P) g.v.push(p[0], p[1], h, 0, 10, h, s); for (const t of tri(P)) g.i.push(o + t);
    }
    for (const g of G.values()) { const parts = []; if (g.v.length / 7 > 65000 && !this.u32) continue; const T = g.v.length / 7 > 65000 ? Uint32Array : Uint16Array; this.blocks.push({ vb: this.buf(new Float32Array(g.v)), ib: this.buf(new T(g.i), 1), n: g.i.length, t: T === Uint32Array ? this.gl.UNSIGNED_INT : this.gl.UNSIGNED_SHORT, x: g.x / g.c, y: g.y / g.c, tall: g.tall }); }
  }
  roads(X, M, R) {
    this.X = X; const n = X.length / 2; this.adj = Array.from({ length: n }, () => []); this.seg = new Map(); const by = [[], [], [], [], [], [], []]; let k = 0;
    for (let i = 0; i < M.length; i += 4) {
      const c = M[i + 1] & 7, one = M[i + 1] & 8, w = M[i + 2], ids = R.subarray(k, k += M[i]); let u = 0; const v = by[c];
      for (let j = 0; j + 1 < ids.length; j++) {
        const a = ids[j], b = ids[j + 1], ax = X[a * 2] / 10, ay = X[a * 2 + 1] / 10, bx = X[b * 2] / 10, by_ = X[b * 2 + 1] / 10, L = Math.hypot(bx - ax, by_ - ay); if (L < .1) continue;
        const an = Math.atan2(bx - ax, -(by_ - ay)), e = w * .22, dx = (bx - ax) / L * e, dy = (by_ - ay) / L * e;
        for (const [x, y, s, t] of [[ax - dx, ay - dy, -1, u], [ax - dx, ay - dy, 1, u], [bx + dx, by_ + dy, 1, u + L], [ax - dx, ay - dy, -1, u], [bx + dx, by_ + dy, 1, u + L], [bx + dx, by_ + dy, -1, u + L]]) v.push(x, y, c, s, t, w, an);
        u += L; const cost = L / [29, 22, 16, 14, 11, 8, 12][c]; this.adj[a].push(b, cost, i); if (!one) this.adj[b].push(a, cost, i);
        const o = { ax, ay, bx, by: by_, w, c, one: !!one, i, a, b }, st = Math.ceil(L / 90); for (let q = 0; q <= st; q++) { const key = Math.floor(mix(ax, bx, q / st) / 100) + ',' + Math.floor(mix(ay, by_, q / st) / 100); const l = this.seg.get(key); if (l) { if (l[l.length - 1] !== o) l.push(o); } else this.seg.set(key, [o]); }
      }
    }
    this.M = M; this.R = R; const all = [5, 4, 6, 3, 2, 1, 0].flatMap(c => by[c]); this.rb = { b: this.buf(new Float32Array(all)), n: all.length / 7 };
  }
  clear(v, dist, yaw) { // the angle with the fewest walls between the camera and the door
    const near = this.solid.filter(b => Math.hypot(b[0] - v.x, b[1] - v.y) < dist * 1.1); let best = null, bs = 1e9;
    for (const pitch of [.52, .66, .82, 1]) for (let i = 0; i < 24; i++) { const a = yaw + i / 24 * 6.2832, c = Math.cos(pitch), dx = Math.sin(a) * c, dy = -Math.cos(a) * c, dz = Math.sin(pitch); let s = pitch * 1.6 + Math.abs(turn(yaw, a)) * .12; for (const b of near) { const x = b[0] - v.x, y = b[1] - v.y, t = (x * dx + y * dy) / (c * c); if (t < 24 || t > dist + 15) continue; const off = Math.hypot(x - dx * t, y - dy * t) - b[3]; if (off < 14 && b[2] > 10 + dz * (t - b[3]) - 4) s += off < 2 ? 2.4 : .7; } if (s < bs) { bs = s; best = { pitch, yaw: a, dist }; } } return best; }
  ground(G) {
    const v = [], B = 60000; v.push(-B, -B, 0, B, -B, 0, B, B, 0, -B, -B, 0, B, B, 0, -B, B, 0);
    for (const kind of [1, 2]) for (const g of G) { if (g[0] !== kind) continue; const P = []; for (let i = 1; i < g.length; i += 2) P.push([g[i], g[i + 1]]); if (P.length > 2) for (const t of tri(P)) v.push(P[t][0], P[t][1], kind); }
    this.gb = { b: this.buf(new Float32Array(v)), n: v.length / 3 }; this.qb = this.buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  }
  // the Stingray: one skin pulled over cross sections, so it keeps its curves
  body() {
    const v = [], add = (p, n, m) => v.push(...p, ...n, ...m);
    const skin = (S, R, mat) => { const pt = [], W = R.length; for (const s of S) pt.push(R.map(r => s(r))); const nm = (i, j) => { const a = pt[Math.max(0, i - 1)][j], b = pt[Math.min(pt.length - 1, i + 1)][j], c = pt[i][Math.max(0, j - 1)], d = pt[i][Math.min(W - 1, j + 1)]; const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); return n; };
      for (let i = 0; i + 1 < pt.length; i++) for (let j = 0; j + 1 < W; j++) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) add(pt[a][b], nm(a, b), typeof mat === 'function' ? mat(pt[a][b]) : mat); };
    const smooth = (K, x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], t = clamp((x - b[0]) / (c[0] - b[0]), 0, 1); return b.map((_, q) => { const m1 = (c[q] - a[q]) / 2, m2 = (d[q] - b[q]) / 2; return (2 * t ** 3 - 3 * t * t + 1) * b[q] + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * c[q] + (t ** 3 - t * t) * m2; }); };
    // x, half width, sill, shoulder height, centre height
    const K = [[-2.3, .70, .42, .70, .74], [-2.18, .80, .30, .76, .82], [-1.75, .90, .22, .84, .86], [-1.24, .955, .2, .88, .86], [-.75, .87, .17, .80, .82], [-.1, .80, .16, .755, .80], [.5, .82, .17, .77, .82], [1.0, .90, .19, .84, .83], [1.32, .92, .2, .85, .81], [1.75, .86, .23, .75, .74], [2.1, .74, .29, .60, .62], [2.3, .54, .36, .49, .50]];
    const xs = Array.from({ length: 57 }, (_, i) => -2.3 + 4.6 * i / 56), ring = Array.from({ length: 33 }, (_, i) => i / 32);
    skin(xs.map(x => { const [, w, lo, sh, ce] = smooth(K, x); return r => { const s = r < .5 ? -1 : 1, t = Math.abs(r - .5) * 2; let y, z; if (t > .55) { const q = (t - .55) / .45; y = w * (1 - .13 * q * q - .02 * Math.sin(q * 3)); z = mix(sh - .1, lo, q); } else { const q = t / .55; y = w * Math.pow(q, .92); const fen = Math.exp(-Math.pow((q - .8) / .22, 2)) * .035; z = ce + (sh - .1 - ce) * Math.pow(q, 5) + fen * (1 - Math.pow(q, 9)); if (x > .5 && x < 1.9) z += .045 * Math.exp(-Math.pow(q / .2, 2)) * Math.sin((x - .5) / 1.4 * 3.14); }
      for (const cx of [-1.24, 1.24]) { const d = Math.hypot(x - cx, z - .345); if (t > .6 && d < .395) { y = w * .62; } } return [x, s * y, z]; }; }), ring, p => [Math.abs(p[1]) < .62 && p[2] < .7 && Math.abs(Math.abs(p[0]) - 1.24) < .42 ? 2 : 0, 0, 0]);
    const C = [[-1.72, .60, .84, .86], [-1.2, .62, .84, .96], [-.75, .64, .81, 1.12], [-.35, .65, .79, 1.2], [.0, .655, .78, 1.19], [.35, .66, .78, 1.06], [.8, .63, .81, .835]];
    skin(Array.from({ length: 25 }, (_, i) => -1.72 + 2.52 * i / 24).map(x => { const [, w, lo, hi] = smooth(C, x); return r => { const th = Math.PI * r, c = -Math.cos(th), s = Math.sin(th); return [x, w * Math.sign(c) * Math.pow(Math.abs(c), .62) * (1 - .2 * s), lo - .03 + (hi - lo + .03) * Math.pow(s, .6)]; }; }), ring, p => [p[2] > 1.085 && p[0] < .12 && p[0] > -.9 || p[0] < -1.02 && Math.abs(p[1]) > .3 || Math.abs(p[0] + .72) < .1 ? 0 : 1, 0, 0]);
    // tail, nose and floor
    const cap = (x, w, lo, hi, d, mat) => { const N = 26, c = [x, 0, (lo + hi) / 2]; for (let i = 0; i < N; i++) { const q = j => { const a = j / N * 6.2832, c1 = Math.cos(a), s1 = Math.sin(a); return [x, w * Math.sign(c1) * Math.pow(Math.abs(c1), .4), c[2] + (hi - lo) / 2 * Math.sign(s1) * Math.pow(Math.abs(s1), .5)]; }; add(c, [d, 0, 0], mat); add(q(i), [d, 0, .1], mat); add(q(i + 1), [d, 0, .1], mat); } };
    cap(-2.3, .70, .42, .73, -1, [0, 0, 0]); cap(2.3, .53, .36, .49, 1, [2, 0, 0]);
    const disc = (x, y, z, r, d, mat, dep = .02) => { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = (i + 1) / 18 * 6.2832, A = [x, y + r * Math.cos(a), z + r * Math.sin(a)], B = [x, y + r * Math.cos(b), z + r * Math.sin(b)]; add([x + d * dep, y, z], [d, 0, 0], mat); add(A, [d, Math.cos(a) * .3, Math.sin(a) * .3], mat); add(B, [d, Math.cos(b) * .3, Math.sin(b) * .3], mat); } };
    for (const y of [-.56, -.33, .33, .56]) { disc(-2.305, y, .585, .098, -1, [3, 0, 0]); disc(-2.318, y, .585, .078, -1, [4, 0, 0]); } for (const y of [-.42, .42]) disc(2.2, y, .54, .07, 1, [5, 0, 0], .1);
    const bar = (x0, x1, w, z0, z1, m) => { const a = [[x0, -w, z0], [x0, w, z0], [x0, w, z1], [x0, -w, z1]], b = a.map(p => [x1, p[1] * .96, p[2]]); const F = [[a, [-1, 0, 0]], [b, [1, 0, 0]], [[a[3], a[2], b[2], b[3]], [0, 0, 1]], [[a[0], a[3], b[3], b[0]], [0, -1, 0]], [[a[1], a[2], b[2], b[1]], [0, 1, 0]]]; for (const [q, n] of F) for (const i of [0, 1, 2, 0, 2, 3]) add(q[i], n, m); };
    bar(-2.37, -2.28, .72, .40, .455, [3, 0, 0]); bar(2.2, 2.33, .5, .395, .43, [3, 0, 0]); bar(-2.1, 2.05, .6, .17, .3, [2, 0, 0]);
    for (const f of [-1, 1]) for (const s of [-1, 1]) { const N = 28, R = .345, yo = s * .9, yi = s * .68, m = k => [k, f > 0 ? 2 : 1, s * .79]; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, q = (t, r, y) => [f * 1.24 + r * Math.cos(t), y, .345 + r * Math.sin(t)]; for (const [t, y] of [[a, yi], [b, yi], [b, yo], [a, yi], [b, yo], [a, yo]]) add(q(t, R, y), [Math.cos(t), 0, Math.sin(t)], m(2)); for (const [r0, r1, y0, y1, k] of [[R, .235, yo, yo, 2], [.235, .2, yo, yo - s * .01, 3], [.2, .06, yo - s * .05, yo - s * .02, i % 6 < 3 ? 3 : 2], [.06, 0, yo - s * .01, yo, 3]]) for (const [t, r, y] of [[a, r0, y0], [b, r0, y0], [b, r1, y1], [a, r0, y0], [b, r1, y1], [a, r1, y1]]) add(q(t, r, y), [0, s, .15], m(k)); } }
    this.cb = { b: this.buf(new Float32Array(v)), n: v.length / 9 };
  }
  pins(list) { // a column of light over every place that matches
    const v = []; for (const p of list) for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) v.push(p.x, p.y, 0, x, y, p.done ? 1 : 0, 0);
    if (this.pb) this.gl.deleteBuffer(this.pb.b); this.pb = { b: this.buf(new Float32Array(v)), n: v.length / 7 };
  }

  /* ---------- streets ---------- */
  nearest(x, y, max = 6) { let best = null, bd = 1e9; for (let r = 0; r <= 6 && !(best && r > 1); r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const L = this.seg.get((Math.floor(x / 100) + i) + ',' + (Math.floor(y / 100) + j)); if (L) for (const s of L) { if (s.c > max || max < 6 && s.c === 0) continue; const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy), 0, 1), px = s.ax + dx * t, py = s.ay + dy * t, d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = { x: px, y: py, a: Math.atan2(dy, dx), d, s, t }; } } } return best; }
  route(x, y) {
    const A = this.nearest(this.car.x, this.car.y), B = this.nearest(x, y, 5.5); if (!A || !B) return null; const n = this.adj.length, D = new Float64Array(n).fill(1e12), F = new Int32Array(n).fill(-1), H = [], X = this.X;
    const up = (c, i) => { let k = H.length; H.push([c, i]); while (k) { const p = (k - 1) >> 1; if (H[p][0] <= c) break; H[k] = H[p]; k = p; } H[k] = [c, i]; }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[k] = H[c]; k = c; } H[k] = l; } return r; };
    const st = (i, w) => { D[i] = w; up(w, i); }; st(A.s.b, 0); if (!A.s.one) st(A.s.a, Math.abs(turn(this.car.a, A.a)) < 1.6 ? 6 : 0);
    const ends = B.s.one ? [B.s.a] : [B.s.a, B.s.b]; let end = -1; while (H.length) { const [c, i] = pop(); if (c > D[i]) continue; if (ends.includes(i)) { end = i; break; } const L = this.adj[i]; for (let q = 0; q < L.length; q += 3) { const w = c + L[q + 1]; if (w < D[L[q]]) { D[L[q]] = w; F[L[q]] = i; up(w, L[q]); } } }
    if (end < 0) return null; const P = [[B.x, B.y]]; for (let i = end; i >= 0; i = F[i]) P.push([X[i * 2] / 10, X[i * 2 + 1] / 10]); P.push([this.car.x, this.car.y]); P.reverse();
    const Q = [P[0]]; for (const p of P) { const l = Q[Q.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5) Q.push(p); } let len = [0]; for (let i = 1; i < Q.length; i++) len.push(len[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    return { P: Q, len, total: len[len.length - 1], s: 0 };
  }
  along(r, s) { s = clamp(s, 0, r.total); let a = 0, b = r.len.length - 1; while (b - a > 1) { const m = (a + b) >> 1; r.len[m] <= s ? a = m : b = m; } const t = (s - r.len[a]) / (r.len[b] - r.len[a] || 1), p = r.P[a], q = r.P[b] || p; return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; }
  go(x, y, done) { // the car drives itself, any steering takes it back
    const r = this.route(x, y); if (!r || r.total < 12) { done?.(); return null; } r.done = done; r.rush = Math.max(1, r.total / 26 / 38); this.trip = r;
    const v = []; for (let i = 0; i + 1 < r.P.length; i++) { const [a, b] = [r.P[i], r.P[i + 1]], an = Math.atan2(b[0] - a[0], -(b[1] - a[1])); for (const [p, s] of [[a, 0], [a, 1], [b, 1], [a, 0], [b, 1], [b, 0]]) v.push(p[0], p[1], s ? an + 200 : an); } if (this.lb) this.gl.deleteBuffer(this.lb.b); this.lb = { b: this.buf(new Float32Array(v)), n: v.length / 3 }; return r;
  }
  stop() { this.trip = null; }
  skip() { const t = this.trip; if (!t) return; t.s = t.total; }
  street() { const n = this.nearest(this.car.x, this.car.y); return n ? this.names[this.M[n.s.i + 3]] : ''; }

  /* ---------- each frame ---------- */
  drive(dt) {
    const c = this.car, k = this.keys; c.brake = 0;
    if (this.trip) {
      const t = this.trip, left = t.total - t.s; if (left <= .5) { c.v = 0; const d = t.done; this.trip = null; d?.(); return; }
      const h = (s) => { const a = this.along(t, s - 4), b = this.along(t, s + 4); return Math.atan2(b[1] - a[1], b[0] - a[0]); }; let bend = 0; for (const f of [10, 22, 38]) bend = Math.max(bend, Math.abs(turn(h(t.s), h(t.s + f))));
      const n = this.nearest(c.x, c.y), top = [38, 30, 24, 21, 18, 14, 18][n?.s.c ?? 5], want = Math.min(mix(top, 7, clamp(bend / 1.2, 0, 1)), Math.sqrt(2 * 5 * left) + .6); if (want < c.v - 1.5) c.brake = 1; c.v += clamp(want - c.v, -14 * dt, 8 * dt);
      t.s = Math.min(t.total, t.s + c.v * dt * mix(1, t.rush, clamp(Math.min(t.s, left) / 260, 0, 1))); const p = this.along(t, t.s), q = this.along(t, t.s + 5 + c.v * .32), a = Math.atan2(q[1] - p[1], q[0] - p[0]), w = Math.min((n?.s.w ?? 8) * .24, 4) * clamp(left / 25, .3, 1), lx = Math.sin(h(t.s)) * (n?.s.one ? 0 : w), ly = -Math.cos(h(t.s)) * (n?.s.one ? 0 : w);
      this.off ||= [0, 0]; const s = 1 - Math.exp(-dt * 3); this.off[0] += (lx - this.off[0]) * s; this.off[1] += (ly - this.off[1]) * s; if (left > 6) { const d = turn(c.a, a); c.a += d * (1 - Math.exp(-dt * 6)); c.steer += (clamp(d * 2.2, -.55, .55) - c.steer) * s; } c.x = p[0] + this.off[0]; c.y = p[1] + this.off[1];
    } else {
      const g = k.up || 0, b = k.down || 0, st = k.steer ?? ((k.left || 0) - (k.right || 0)); c.v += (g * 11 - b * (c.v > .5 ? 24 : 6) - c.v * (g ? .18 : .5)) * dt; c.v = clamp(c.v, -6, 46); if (!g && !b && Math.abs(c.v) < .25) c.v = 0; c.brake = b && c.v > .5 ? 1 : 0;
      c.steer += (st * mix(.62, .1, clamp(Math.abs(c.v) / 38, 0, 1)) - c.steer) * (1 - Math.exp(-dt * 7)); c.a += Math.tan(c.steer) / 2.5 * c.v * dt; let nx = c.x + Math.cos(c.a) * c.v * dt, ny = c.y + Math.sin(c.a) * c.v * dt; const n = this.nearest(nx, ny);
      if (n) { const m = Math.max(2.4, n.s.w / 2 - .4); if (n.d > m) { const f = (n.d - m) / n.d; nx += (n.x - nx) * f; ny += (n.y - ny) * f; c.v *= Math.exp(-dt * 1.1); } if (!st && Math.abs(c.v) > 2) { let d = turn(c.a, n.a); if (Math.abs(d) > 1.5708) d = turn(c.a, n.a + Math.PI); if (Math.abs(d) < .6) c.a += d * (1 - Math.exp(-dt * 2.6)); } }
      c.x = nx; c.y = ny; this.off = [0, 0];
    }
    c.spin += c.v * dt / .345; c.roll = (c.roll || 0) + c.v * dt;
  }
  fly(g, ms = 2200) { this.from = { ...this.cam }; this.to = { ...this.cam, ...g }; this.to.yaw = this.cam.yaw + turn(this.cam.yaw, this.to.yaw); this.t0 = performance.now(); this.ms = this.calm ? 1 : ms; this.hop = clamp(Math.hypot(this.to.x - this.cam.x, this.to.y - this.cam.y) * .35, 0, 5000); }
  tick(now) {
    if (!this.on) return; requestAnimationFrame(this.tick); const raw = now - (this.last || now), dt = Math.min(.05, raw / 1000); this.last = now; this.time += dt; if (document.hidden) return;
    if (raw > 30 && raw < 400) this.slow++; else this.slow = Math.max(0, this.slow - .25); if (this.slow > 45 && this.scale > .6) { this.scale *= .82; this.slow = 0; }
    const C = this.cam, c = this.car; if (this.mode === 'drive') this.drive(dt);
    if (this.to) { const t = clamp((now - this.t0) / this.ms, 0, 1), e = ease(t); for (const k in this.to) C[k] = mix(this.from[k], this.to[k], e); C.dist += this.hop * Math.sin(Math.PI * e) * .8; if (this.to.car) { } if (t >= 1) { this.to = null; Object.assign(this.goal, C); } }
    else if (this.mode === 'drive') { const s = 1 - Math.exp(-dt * 4); C.x += (c.x + Math.cos(c.a) * 4 - C.x) * (1 - Math.exp(-dt * 14)); C.y += (c.y + Math.sin(c.a) * 4 - C.y) * (1 - Math.exp(-dt * 14)); const tall = this.w < this.h; C.z = tall ? -1.7 : 1.1; C.yaw += turn(C.yaw, c.a - Math.PI / 2 + (this.lookx || 0)) * s; C.dist += (mix(tall ? 16 : 9, tall ? 20 : 13.5, clamp(c.v / 34, 0, 1)) - C.dist) * s; C.pitch += ((tall ? .28 : .17) - C.pitch) * s; }
    else if (this.mode === 'stand') { if (!this.calm && !this.held && this.base != null) this.goal.yaw = this.base + Math.sin((this.time - this.t1) * .22) * .13; const s = 1 - Math.exp(-dt * 5); for (const k of ['x', 'y', 'z', 'dist', 'yaw', 'pitch']) C[k] += (this.goal[k] - C[k]) * s; }
    else { const s = 1 - Math.exp(-dt * 7), g = this.goal; const k = this.keys, m = C.dist * dt * .9, px = (k.right || 0) - (k.left || 0), py = (k.up || 0) - (k.down || 0); if (px || py) { g.x += (Math.cos(C.yaw) * px - Math.sin(C.yaw) * py) * m; g.y += (Math.sin(C.yaw) * px + Math.cos(C.yaw) * py) * m; } for (const q of ['x', 'y', 'z', 'dist', 'yaw', 'pitch']) C[q] += (g[q] - C[q]) * s; }
    this.draw(); this.onframe?.(now);
  }
  start() { if (this.on) return; this.on = 1; this.last = 0; requestAnimationFrame(this.tick); }
  halt() { this.on = 0; this.keys = {}; }
  mats() { const C = this.cam, a = this.w / this.h, f = a < 1 ? 1.02 : .82, cp = Math.cos(C.pitch), e = [C.x + Math.sin(C.yaw) * cp * C.dist, C.y - Math.cos(C.yaw) * cp * C.dist, Math.max(.7, C.z + Math.sin(C.pitch) * C.dist)]; const near = clamp(e[2] * .12, .5, 60), V = look(e, [C.x, C.y, C.z]); this.eye = e; this.V = V; this.fov = f; this.near = near; return this.MVP = mul(persp(f, a, near, 90000), V); }
  project(x, y, z = 0) { const m = this.MVP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 1) return null; return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.w, y: (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.h, w }; }
  draw() {
    const gl = this.gl, W = this.cv.clientWidth, H = this.cv.clientHeight, q = Math.round(W * this.scale), r = Math.round(H * this.scale); if (this.cv.width !== q || this.cv.height !== r) { this.cv.width = q; this.cv.height = r; } this.w = W; this.h = H; gl.viewport(0, 0, q, r);
    const M = this.mats(), c = this.car, over = clamp((this.eye[2] - 120) / 500, 0, 1), fogd = mix(1500, 26000, clamp(this.eye[2] / 2600, 0, 1)), P = this.P; gl.clearColor(.02, .025, .05, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = p => { gl.useProgram(p.p); const u = p.u; if (u.M) gl.uniformMatrix4fv(u.M, false, M); if (u.eye) gl.uniform3fv(u.eye, this.eye); if (u.fogd) gl.uniform1f(u.fogd, fogd); if (u.car) gl.uniform4f(u.car, c.x, c.y, Math.cos(c.a), Math.sin(c.a)); if (u.beam) gl.uniform1f(u.beam, 1); return u; };
    const at = (p, b, st, L) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i); for (const [n, s, o] of L) if (p.a[n] >= 0) { gl.enableVertexAttribArray(p.a[n]); gl.vertexAttribPointer(p.a[n], s, gl.FLOAT, false, st * 4, o * 4); } };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    let u = use(P.s); const V = this.V, t = Math.tan(this.fov / 2), a = W / H; gl.uniform3f(u.X, V[0] * t * a, V[4] * t * a, V[8] * t * a); gl.uniform3f(u.Y, V[1] * t, V[5] * t, V[9] * t); gl.uniform3f(u.Z, -V[2], -V[6], -V[10]); at(P.s, this.qb, 2, [['a', 2, 0]]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    use(P.g); at(P.g, this.gb.b, 3, [['a', 3, 0]]); gl.drawArrays(gl.TRIANGLES, 0, this.gb.n);
    u = use(P.r); gl.uniform1f(u.wide, this.eye[2] * .0022 * over); gl.uniform1f(u.over, over); at(P.r, this.rb.b, 7, [['a', 3, 0], ['b', 4, 3]]); gl.drawArrays(gl.TRIANGLES, 0, this.rb.n);
    if (this.trip && this.lb) { u = use(P.l); gl.uniform1f(u.w, .28 + this.eye[2] * .005); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); at(P.l, this.lb.b, 3, [['a', 3, 0]]); gl.drawArrays(gl.TRIANGLES, 0, this.lb.n); gl.disable(gl.BLEND); }
    gl.enable(gl.DEPTH_TEST); u = use(P.b); const pk = this.pick; gl.uniform4f(u.pick, pk?.x || 0, pk?.y || 0, 0, pk ? 34 : 0);
    const far = this.tv ? mix(1300, 4200, over) : mix(2300, 9500, over), cx = this.cam.x, cy = this.cam.y, fx = -V[2], fy = -V[6];
    for (const b of this.blocks) { if (!b.tall) { const dx = b.x - this.eye[0], dy = b.y - this.eye[1]; if (Math.hypot(b.x - cx, b.y - cy) > far) continue; if (this.cam.pitch < .6 && dx * fx + dy * fy < -700) continue; } at(P.b, b.vb, 7, [['a', 3, 0], ['b', 4, 3]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ib); gl.drawElements(gl.TRIANGLES, b.n, b.t, 0); }
    if (this.eye[2] < 420) { u = use(P.c); gl.uniform4f(u.at, c.x, c.y, Math.cos(c.a), Math.sin(c.a)); gl.uniform1f(u.spin, c.spin % 6.28318); gl.uniform1f(u.steer, c.steer); gl.uniform1f(u.brake, c.brake || 0); gl.uniform1f(u.roll, (c.roll || 0) % 1000); at(P.c, this.cb.b, 9, [['a', 3, 0], ['n', 3, 3], ['m', 3, 6]]); gl.drawArrays(gl.TRIANGLES, 0, this.cb.n); }
    if (this.pb?.n) { u = use(P.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); const st = this.mode === 'stand'; if (st) gl.disable(gl.DEPTH_TEST); gl.uniform1f(u.fat, st ? 2.6 : 1); at(P.p, this.pb.b, 7, [['a', 3, 0], ['b', 4, 3]]); gl.drawArrays(gl.TRIANGLES, 0, this.pb.n); gl.depthMask(true); gl.disable(gl.BLEND); }
  }
}
function tri(P) { // ear clipping, good enough for roofs and lakes
  const n = P.length, I = P.map((_, i) => i), o = [], X = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); let A = 0; for (let i = 0; i < n; i++) A += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1]; if (A < 0) I.reverse(); let g = n * n;
  while (I.length > 3 && g-- > 0) { let cut = false; for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (X(a, b, c) <= 0) continue; let ok = true; for (const p of I) if (p !== a && p !== b && p !== c && X(a, b, p) >= 0 && X(b, c, p) >= 0 && X(c, a, p) >= 0) { ok = false; break; } if (ok) { o.push(a, b, c); I.splice(i, 1); cut = true; break; } } if (!cut) { o.push(I[0], I[1], I[2]); I.splice(1, 1); } }
  if (I.length === 3) o.push(...I); return o;
}

/* ---------- the guide on top ---------- */
export const MOODS = [['now', 'Right now'], ['dinner', 'Dinner', v => /Restaurant|Steak/.test(v.cat)], ['date', 'Date night', v => v.filters.includes('date-night')], ['drinks', 'Drinks', v => /Cocktail|Rooftop|Speakeasy|Wine/.test(v.cat)], ['business', 'Business', v => v.filters.some(f => /business|client/.test(f))], ['coffee', 'Coffee', v => /Coffee/.test(v.cat) || v.filters.includes('solo-coffee')], ['brunch', 'Brunch', v => v.filters.includes('weekend-brunch')], ['cigars', 'Cigars', v => /Cigar/.test(v.cat) || v.filters.includes('cigars')], ['music', 'Live music', v => /Music/.test(v.cat) || v.filters.includes('live-music')], ['late', 'Late night', v => v.filters.includes('late-night')], ['play', 'Golf and tennis', v => /Golf|Tennis|Recreation/.test(v.cat)], ['all', 'Everything', () => true]];
const nowMood = () => { const d = new Date(), h = d.getHours(), wk = d.getDay() % 6 === 0; return h >= 5 && h < 11 ? 'coffee' : h < 15 && h >= 11 ? (wk ? 'brunch' : 'business') : h < 18 && h >= 15 ? 'drinks' : h >= 18 && h < 22 ? 'dinner' : 'late'; };
const nowLine = { coffee: 'It is morning, so coffee first.', brunch: 'It is the weekend, so brunch.', business: 'It is the middle of the day, so somewhere to do business.', drinks: 'It is late afternoon, so an early drink.', dinner: 'It is dinner time.', late: 'It is late, so these are the late rooms.' };

export function guide({ el, db, tv, calm, store, snd, stage, hint, onlist, onclose, keep, isKept }) {
  const phone = () => !tv && innerWidth < 760; let C, V = [], list = [], cur = null, mood = 'now', hood = null, ready, been = new Set(store.get('been', []));
  el.innerHTML = `<canvas></canvas><div class="cshade"></div><div class="labels" aria-hidden="true"></div><p class="cload">Lighting up Charlotte</p>
  <header class="ctop"><div class="chead"><h2 tabindex="-1">Charlotte</h2><p class="cline" aria-live="polite"></p></div><div class="ctools"><button data-c="car">Take the car out</button><button data-c="list">Read it as a list</button><button data-c="out" class="cx">Back inside</button></div></header>
  <div class="cmood" role="group" aria-label="What are you after?">${MOODS.map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('')}</div>
  <div class="cards2" role="group" aria-label="Places"></div>
  <article class="cinfo" hidden></article>
  <div class="cdrive" hidden><div class="dash"><b class="spd">0</b><span>mph</span></div><div class="road"><b></b><span></span></div><div class="dbtn"><button data-c="pass" hidden></button><button data-c="skip">Skip the drive</button><button data-c="map">Back to the map</button></div></div>
  <div class="pad2" hidden><div class="wheel"><i></i></div><div class="ped"><button data-p="down">Brake</button><button data-p="up">Gas</button></div></div>
  <small class="osm">Map data from OpenStreetMap contributors</small>`;
  const Q = s => $(s, el), cards = Q('.cards2'), info = Q('.cinfo'), labels = Q('.labels'), drv = Q('.cdrive'), pad = Q('.pad2');
  const say = t => { Q('.cline').textContent = t; };
  function filter() {
    const k = mood === 'now' ? nowMood() : mood, f = MOODS.find(m => m[0] === k)[2]; list = V.filter(v => f(v) && (!v.soon || k === 'all') && (!hood || v.hood === hood)); if (!list.length) { hood = null; list = V.filter(f); }
    const o = C.mode === 'drive' || !C.cam ? C.car : C.goal; list.sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y));
    cards.innerHTML = list.map(v => `<button data-v="${v.id}" class="${been.has(v.name) ? 'been' : ''}">${v.img ? `<img src="img/city/${esc(v.img)}.webp" alt="" loading="lazy">` : `<span class="noimg2">${esc(v.name[0])}</span>`}<b>${esc(v.name)}</b><small>${esc(v.cat)}${v.price ? ', ' + esc(v.price) : ''}</small></button>`).join(''); cards.scrollLeft = 0;
    $$('.cmood button', el).forEach(b => { const on = b.dataset.m === mood; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); C.pins(list.map(v => ({ ...v, done: been.has(v.name) })));
    labels.innerHTML = list.map(v => `<span data-l="${v.id}">${esc(v.name)}</span>`).join(''); const L = $$('span', labels); list.forEach((v, i) => { v.el = L[i]; v.shown = null; });
    say(`${mood === 'now' ? nowLine[k] + ' ' : ''}${list.length} ${list.length === 1 ? 'place' : 'places'}${hood ? ' around ' + db.find(c => c.id === hood).name.split(' / ')[0] : ''}.${been.size ? ` You have been to ${been.size}.` : ''}`);
  }
  function bounds(l) { const xs = l.map(v => v.x).sort((a, b) => a - b), ys = l.map(v => v.y).sort((a, b) => a - b), m = a => a[a.length >> 1]; return { x: m(xs), y: m(ys) }; }
  function mapView(ms) { C.mode = 'map'; C.stop(); C.pick = null; cur = null; info.hidden = true; drv.hidden = true; pad.hidden = true; cards.hidden = false; el.dataset.mode = 'map'; const b = hood ? bounds(list) : { x: C.car.x, y: C.car.y }; C.fly({ x: b.x, y: b.y, z: 0, dist: hood ? 2100 : phone() ? 3600 : 2700, pitch: .62, yaw: C.cam.yaw }, ms); filter(); }
  function only(v) { C.pins([v]); labels.innerHTML = `<span data-l="${v.id}">${esc(v.name)}</span>`; v.el = labels.firstChild; v.shown = null; list = [v]; }
  function choose(v, { stay } = {}) {
    cur = v; C.pick = v; $$('button', cards).forEach(b => b.classList.toggle('on', +b.dataset.v === v.id)); snd.note(420, .03);
    if (stay) return C.fly({ x: v.x, y: v.y, z: 0, dist: 900, pitch: .6, yaw: C.cam.yaw + .25 }, 1100);
    C.mode = 'stand'; el.dataset.mode = 'stand'; cards.hidden = true; const g = { x: v.x, y: v.y, z: 10, ...C.clear(v, phone() ? 330 : 300, C.cam.yaw) }; if (phone()) { g.x += Math.sin(g.yaw) * 105; g.y -= Math.cos(g.yaw) * 105; } else { g.x += Math.cos(g.yaw) * 42; g.y += Math.sin(g.yaw) * 42; } C.base = g.yaw; C.t1 = C.time; C.goal = { ...C.cam, ...g }; C.fly(g, 2400); only(v); card(v);
  }
  function card(v, arrived) {
    const q = encodeURIComponent((v.mapq || v.name + ' Charlotte')), [la, lo] = [C.org[0] + v.y / C.org[3], C.org[1] + v.x / C.org[2]].map(n => n.toFixed(6));
    info.innerHTML = `${v.img ? `<img src="img/city/${esc(v.img)}.webp" alt="${esc(v.name)}">` : ''}<div class="cbody"><p class="cno">${arrived ? 'You are here. ' : ''}${esc(v.cat)}${v.price ? ', ' + esc(v.price) : ''}</p><h3 tabindex="-1">${esc(v.name)}</h3><p class="cdesc">${clean(v.desc)}</p>${v.best.length ? `<p class="cbest"><b>Good for</b> ${v.best.map(clean).join(', ')}</p>` : ''}<p class="cbest"><b>Getting in</b> ${clean(v.access)}</p>
    <div class="cacts">${arrived ? '<button data-c="on">Keep driving</button>' : '<button data-c="drive">Drive there</button>'}<button data-c="keep">${isKept('city:v' + v.id) ? 'Kept' : 'Keep'}</button><a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la},${lo}" target="_blank" rel="noopener">Street View</a><a href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener">Directions</a>${v.site ? `<a href="https://${esc(v.site.replace(/^https?:\/\//, ''))}" target="_blank" rel="noopener">Their site</a>` : ''}<button data-c="shut">Close</button></div></div>`;
    info.hidden = false; info.classList.remove('in'); void info.offsetWidth; info.classList.add('in'); $('.cacts button', info).focus({ preventScroll: true });
  }
  function wheel() { C.mode = 'drive'; C.pick = null; info.hidden = true; cards.hidden = true; drv.hidden = false; el.dataset.mode = 'drive'; pad.hidden = !matchMedia('(hover:none)').matches && !phone(); const c = C.car; C.fly({ x: c.x + Math.cos(c.a) * 4, y: c.y + Math.sin(c.a) * 4, z: phone() ? -1.7 : 1.1, dist: phone() ? 16 : 9, pitch: phone() ? .28 : .17, yaw: c.a - Math.PI / 2 }, 2300); snd.whoosh(); }
  function driveTo(v) { cur = v; const wasFar = Math.hypot(C.cam.x - C.car.x, C.cam.y - C.car.y); wheel(); C.pick = v; Q('[data-c=skip]').hidden = false; C.keys = {};
    setTimeout(() => { if (C.mode !== 'drive') return; const r = C.go(v.x, v.y, () => arrive(v)); if (r) say(`${(r.total / 1609).toFixed(1)} miles to ${v.name}.`); }, calm ? 0 : 1500); Q('[data-c=skip]').focus({ preventScroll: true }); }
  function arrive(v) { if (!been.has(v.name)) { been.add(v.name); store.set('been', [...been]); } snd.clunk(); C.mode = 'stand'; el.dataset.mode = 'stand'; drv.hidden = true; pad.hidden = true; C.pick = v; C.base = null; const g = { x: mix(C.car.x, v.x, .5), y: mix(C.car.y, v.y, .5), z: 7, dist: 78, pitch: .2, yaw: C.cam.yaw + .5 }; C.goal = { ...C.cam, ...g }; C.fly(g, 1900); card(v, true); filter(); only(v); cards.hidden = true; }
  const act = { keep: () => { keep(cur); const b = $('[data-c=keep]', info); if (b) b.textContent = isKept('city:v' + cur.id) ? 'Kept' : 'Keep'; }, pass: () => { if (passing) { keep(passing); passing = null; } }, car: () => { cur = null; Q('[data-c=skip]').hidden = true; wheel(); hint(tv ? 'Up is gas, down is brake, left and right steer. Back returns to the map.' : phone() ? 'Slide the wheel to steer. Hold the gas.' : 'Arrow keys or WASD to drive.', 6000); if (tv) document.activeElement?.blur(); }, drive: () => driveTo(cur), on: () => act.car(), skip: () => C.skip(), map: () => { mapView(1900); back1(); }, shut: () => { const v = cur; mapView(1500); setTimeout(() => (v && $(`[data-v="${v.id}"]`, cards) || $('button', cards))?.focus({ preventScroll: true }), 50); }, out: () => close(), list: () => { onlist?.(hood || 'uptown'); } };
  const back1 = () => { if (tv || document.documentElement.classList.contains('keys')) $('button', cards)?.focus({ preventScroll: true }); };
  function close(quiet) { el.classList.remove('on'); document.documentElement.classList.remove('has-city'); C?.halt(); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 450); stage && (stage.paused = false); if (!quiet) onclose?.(); }
  el.addEventListener('click', ev => {
    const b = ev.target.closest('button,a'); if (!b || !C?.org) { if (b?.dataset.c === 'out') close(); return; } const d = b.dataset; ev.stopPropagation(); if (d.c) return act[d.c]?.();
    if (d.m) { mood = d.m; hood = d.m === 'all' || d.m === 'now' ? null : hood; if (C.mode !== 'map') mapView(1400); else { filter(); } snd.note(500, .04); return; } if (d.v !== undefined) return choose(V[+d.v]);
  });
  cards.addEventListener('focusin', ev => { const b = ev.target.closest('[data-v]'); if (!b || !(tv || document.documentElement.classList.contains('keys'))) return; cards.scrollTo({ left: b.offsetLeft - cards.clientWidth * .3, behavior: calm ? 'auto' : 'smooth' }); choose(V[+b.dataset.v], { stay: 1 }); });
  /* hands */
  const cv = Q('canvas'), pts = new Map(); let moved = 0, pin = 0;
  cv.addEventListener('pointerdown', ev => { pts.set(ev.pointerId, [ev.clientX, ev.clientY]); cv.setPointerCapture(ev.pointerId); moved = 0; if (C) { C.held = 1; if (C.to && C.mode !== 'drive') { C.to = null; C.goal = { ...C.goal, ...C.cam }; } } });
  cv.addEventListener('pointermove', ev => {
    const p = pts.get(ev.pointerId); if (!p || !C?.org) return; const dx = ev.clientX - p[0], dy = ev.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); const g = C.goal;
    if (pts.size === 2) { const o = [...pts.entries()].find(e => e[0] !== ev.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(ev.clientX - o[0], ev.clientY - o[1]), t = Math.atan2(ev.clientY - o[1], ev.clientX - o[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]); if (C.mode !== 'drive') { g.dist = clamp(g.dist * a / b, 70, 42000); g.yaw += turn(0, t); } }
    else if (C.mode === 'map' && !(ev.buttons & 2) && !ev.shiftKey) { const k = g.dist * .92 / innerHeight, s = Math.sin(C.cam.yaw), c = Math.cos(C.cam.yaw), v = dy * k / Math.max(.45, Math.sin(C.cam.pitch)); g.x -= dx * k * c + v * s; g.y -= dx * k * s - v * c; }
    else if (C.mode === 'drive') C.lookx = clamp((C.lookx || 0) - dx * .006, -2.6, 2.6); else { C.base = null; g.yaw -= dx * .006; g.pitch = clamp(g.pitch + dy * .004, .08, 1.3); } p[0] = ev.clientX; p[1] = ev.clientY;
  });
  const up = ev => { if (!pts.delete(ev.pointerId)) return; if (C) { C.held = 0; C.lookx = 0; } if (moved < 7 && C?.mode !== 'drive' && ev.type === 'pointerup') { let b = null, bd = 46; for (const v of list) { const p = C.project(v.x, v.y, 0), q = v.el && v.shown ? v.at : null; if (!p) continue; const d = Math.min(Math.hypot(p.x - ev.clientX, p.y - ev.clientY), q && ev.clientX > q.x - 8 && ev.clientX < q.x + q.w + 8 && Math.abs(ev.clientY - q.y) < 20 ? 0 : 99); if (d < bd) { bd = d; b = v; } } if (b) choose(b); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', ev => ev.preventDefault());
  el.addEventListener('wheel', ev => { if (ev.target.closest('.cinfo,.cards2,.cmood') || !C?.org) return; ev.preventDefault(); if (C.mode === 'drive') return; if (C.to) { C.to = null; C.goal = { ...C.goal, ...C.cam }; } C.goal.dist = clamp(C.goal.dist * Math.exp(ev.deltaY * .0013), 70, 42000); if (C.mode === 'map') C.goal.pitch = clamp(mix(.34, .95, (Math.log(C.goal.dist) - 5) / 5), .3, 1); }, { passive: false });
  const wh = Q('.wheel'); wh.addEventListener('pointerdown', ev => { wh.setPointerCapture(ev.pointerId); turnW(ev); }); wh.addEventListener('pointermove', ev => { if (wh.hasPointerCapture(ev.pointerId)) turnW(ev); }); const turnW = ev => { const r = wh.getBoundingClientRect(), x = clamp((ev.clientX - r.left - r.width / 2) / (r.width * .42), -1, 1); C.stop(); C.keys.steer = -x; $('i', wh).style.translate = x * r.width * .34 + 'px 0'; }; for (const n of ['pointerup', 'pointercancel']) wh.addEventListener(n, () => { delete C.keys.steer; $('i', wh).style.translate = ''; });
  $$('[data-p]', pad).forEach(b => { b.addEventListener('pointerdown', ev => { b.setPointerCapture(ev.pointerId); C.stop(); C.keys[b.dataset.p] = 1; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { C.keys[b.dataset.p] = 0; }); });
  const K = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }; const tap = {};
  function key(k, held) { // true when the car took it
    if (!C?.org) return false; if (C.mode === 'drive' && K[k]) { const n = K[k]; if (C.trip) C.stop(); C.keys[n] = 1; clearTimeout(tap[n]); if (!held) tap[n] = setTimeout(() => { C.keys[n] = 0; }, n === 'up' ? 900 : 260); document.activeElement?.blur?.(); return true; }
    if (C.mode === 'map' && 'wasd'.includes(k) && k.length === 1) { C.keys[K[k]] = 1; return true; } return false;
  }
  addEventListener('keyup', ev => { const n = K[ev.key]; if (n && C) { clearTimeout(tap[n]); C.keys[n] = 0; } });
  function back() { if (!C?.org) return close(); if (C.mode === 'drive') return act.map(); if (C.mode === 'stand') return act.shut(); if (hood) { hood = null; return mapView(1200); } close(); }
  let lt = 0, passing = null; function frame(now) {
    const W = innerWidth, H = innerHeight, used = []; const show = C.mode === 'map' && !C.to || C.mode === 'map'; if (now - lt < (tv ? 90 : 30)) return; lt = now; let n = 0; const most = phone() ? 9 : 22, floor = phone() ? H - 250 : H - 210;
    for (const v of [...list].sort((a, b) => (b === cur) - (a === cur))) { let ok = false, x = 0, y = 0; if (show && n < most) { const p = C.project(v.x, v.y, 0), t = C.project(v.x, v.y, clamp((p?.w || 0) * .09, 24, 800)); if (p && t) { const w = v.name.length * (tv ? 12.5 : 8.2) + 22; x = t.x + 8; y = t.y; ok = x > 6 && x + w < W - 6 && y > (phone() ? 172 : 150) && y < floor && !used.some(r => x < r[0] + r[2] && x + w > r[0] && Math.abs(y - r[1]) < 32); if (ok) { used.push([x, y, w]); n++; v.at = { x, y, w }; } } } if (ok) v.el.style.transform = `translate(${x.toFixed(1)}px,${(y - 15).toFixed(1)}px)`; if (v.shown !== ok) { v.shown = ok; v.el.classList.toggle('on', ok); } v.el.classList.toggle('sel', v === cur); }
    if (C.mode === 'drive') { Q('.spd').textContent = Math.round(Math.abs(C.car.v) * 2.237); if (now - pin > 350) { pin = now; Q('.road b').textContent = C.street() || 'Side street'; const t = C.trip; Q('.road span').textContent = t && cur ? `${((t.total - t.s) / 1609).toFixed(1)} miles to ${cur.name}` : 'Charlotte, North Carolina'; Q('[data-c=skip]').hidden = !t; let nv = null, nd = 70; if (!t) for (const v of V) { const d = Math.hypot(v.x - C.car.x, v.y - C.car.y); if (d < nd) { nd = d; nv = v; } } passing = nv; const pb = Q('[data-c=pass]'); pb.hidden = !nv; if (nv) pb.textContent = isKept('city:v' + nv.id) ? nv.name + ', kept' : 'Keep ' + nv.name; if (!t) for (const v of V) if (!been.has(v.name) && Math.hypot(v.x - C.car.x, v.y - C.car.y) < 45) { been.add(v.name); store.set('been', [...been]);  } } }
  }
  async function open(where) {
    el.hidden = false; void el.offsetWidth; el.classList.add('on'); document.documentElement.classList.add('has-city'); stage && (stage.paused = true); snd.whoosh(); $('h2', el).focus({ preventScroll: true });
    if (!ready) ready = (async () => { C = api.city = new City(cv, { tv, calm }); await C.load('data/charlotte.json'); let i = 0; V = db.flatMap(c => c.venues.map(v => ({ ...v, hood: c.id, x: C.venues[i][0], y: C.venues[i][1], img: C.venues[i][2], id: i++ }))); C.onframe = frame; cv.addEventListener('webglcontextlost', () => location.reload()); el.classList.add('ready'); })().catch(e => { console.error(e); ready = null; close(); onlist?.('uptown'); throw e; });
    try { await ready; } catch { return; } const one = /^[vd]\d+$/.test(where || '') ? V[+where.slice(1)] : null, h = where && db.some(c => c.id === where) ? where : null; hood = h; if (h) mood = 'all'; else if (one) { mood = 'all'; } else if (where !== 'drive') mood = 'now'; C.start(); filter();
    if (where === 'drive') { C.cam = { x: C.car.x, y: C.car.y, z: 1, dist: 500, yaw: C.car.a - 2.4, pitch: .7 }; return act.car(); }
    C.cam = { x: -900, y: -1700, z: 0, dist: 9000, yaw: -1.1, pitch: .42 }; if (one) { C.mode = 'map'; Object.assign(C.cam, { x: one.x, y: one.y, dist: 2600, pitch: .7 }); cards.hidden = true; if (where[0] === 'd') { cur = one; driveTo(one); } else choose(one); return; } mapView(3400); if (tv || document.documentElement.classList.contains('keys')) setTimeout(back1, 60);
  }
  const api = { open, close, back, key, get mode() { return C?.mode; } }; return api;
}
