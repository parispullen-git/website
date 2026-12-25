// The camera. Each room photo becomes a relief: every pixel is pushed to the distance its depth map
// says, so the camera can move through the picture and near things slide past far ones.
const NEAR = 1, FAR = 3.4, GX = 220;

const VS = `attribute vec2 a;uniform sampler2D D;uniform vec3 c;uniform vec2 pan;uniform float asp,zoom,view;varying vec2 v;
float dep(vec2 p){float d=texture2D(D,p).r;return 1./(d*(1./${NEAR.toFixed(1)}-1./${FAR.toFixed(1)})+1./${FAR.toFixed(1)});}
void main(){v=a;float z=dep(a);vec2 u=(a-.5)*vec2(asp,-1.);vec2 p=u*z-c.xy;float w=z-c.z;
gl_Position=vec4((p.x-pan.x*w)*zoom/view,(p.y-pan.y*w)*zoom,1.02*w-.1,w);}`;

const FS = `precision highp float;varying vec2 v;uniform sampler2D T,S;uniform float t,dark,tv,res,asp,wake,gel;uniform vec3 G,G2;uniform float split,lift;uniform vec2 torch;uniform vec3 L[4];uniform vec4 Q;uniform vec2 px;
void main(){vec3 col=texture2D(T,v).rgb;float fl=0.;
for(int i=0;i<4;i++){float f=.55+.25*sin(t*9.+float(i)*4.)+.2*sin(t*23.+float(i)*7.+v.x*30.);vec2 d=(v-L[i].xy)*vec2(asp,1.);fl+=f*L[i].z*exp(-dot(d,d)*90.);}
float near=9.;for(int i=0;i<4;i++){if(L[i].z>0.)near=min(near,length((v-L[i].xy)*vec2(asp,1.)));}if(near>8.)near=length((v-.5)*vec2(asp,1.));
col*=1.+fl*.55;col+=vec3(1.,.55,.2)*fl*.05;
if(Q.z>0.){vec2 q=(v-Q.xy)/Q.zw;float on=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
 float open=smoothstep(0.,1.,tv*1.6-abs(q.y-.5)*1.4)*step(.001,tv);vec3 s=texture2D(S,q).rgb*1.08;s+=vec3(.8,.9,1.)*pow(max(0.,1.-abs(tv-.35)*4.),2.)*exp(-abs(q.y-.5)*22.);
 col=mix(col,s,on*open);vec2 g=(v-(Q.xy+Q.zw*.5))*vec2(asp,1.);col+=vec3(.32,.42,.62)*tv*.16*exp(-dot(g,g)*9.)*(1.-on);}
float lum=dot(col,vec3(.3,.59,.11));vec3 GG=mix(G,G2,split*smoothstep(.30,.70,v.x+(v.y-.5)*.25));vec3 tint=GG*(lum*1.5+lum*lum*.7)+vec3(1.,.93,.85)*smoothstep(.62,1.,lum)*.45;col=mix(col,tint,gel*.8)*lift;
float lit=smoothstep(wake*2.6,wake*2.6-.55,near);col*=mix(.035,1.,lit);
vec2 p=(gl_FragCoord.xy-torch)/px.y;float beam=smoothstep(.27,.04,length(p));
vec3 night=col*vec3(.075,.09,.14)+col*beam*vec3(1.05,1.02,.95)+vec3(.02,.03,.05)*beam;
col=mix(col,night,dark);gl_FragColor=vec4(col,1.);}`;

const WV = `attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0.,1.);}`;
const WF = `precision mediump float;varying vec2 v;uniform sampler2D T;uniform vec2 o;uniform float w,fade;
void main(){vec2 d=v-o;float r=length(d);vec3 s=vec3(0.);float n=0.;
for(int i=0;i<14;i++){float k=float(i)/13.;float sc=1.-w*k*(.25+r*.55);vec2 q=o+d*sc;float g=1.-k*.6;
 s.r+=texture2D(T,o+d*(sc-w*.035)).r*g;s.g+=texture2D(T,q).g*g;s.b+=texture2D(T,o+d*(sc+w*.035)).b*g;n+=g;}
gl_FragColor=vec4(s/n*fade,1.);}`;

const PV = `attribute vec3 a;uniform vec3 c;uniform vec2 pan;uniform float asp,zoom,view,t,dpr;varying float al;
void main(){float z=a.z;vec2 u=a.xy*vec2(asp,1.)+vec2(sin(t*.11+a.z*40.),cos(t*.09+a.x*30.))*.03;vec2 p=u*z-c.xy;float w=z-c.z;
gl_Position=vec4((p.x-pan.x*w)*zoom/view,(p.y-pan.y*w)*zoom,1.02*w-.1,w);gl_PointSize=dpr*zoom*1.3/max(w,.2);al=.16+.16*sin(t*.7+a.x*50.);}`;
const PF = `precision highp float;varying float al;uniform float dark;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.86,.66)*smoothstep(.5,.0,d)*al*(1.-dark*.8),0.);}`;

export const ease = {
  arrive: x => x < .12 ? x * .35 : .042 + .958 * Math.pow((x - .12) / .88, 1.7),
  out: x => 1 - Math.pow(1 - x, 4),
  in: x => x * x * x,
  io: x => (x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2),
};

export class Stage {
  constructor(canvas, { tv = false, calm = false } = {}) {
    this.cv = canvas; this.tvMode = tv; this.calm = calm;
    const gl = this.gl = canvas.getContext('webgl', { antialias: !tv, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    if (!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) throw new Error('no vertex textures');
    this.rooms = new Map(); this.tweens = [];
    this.cam = { k: 0, px: 0, py: 0, zoom: 1, warp: 0, fade: 1, ox: .5, oy: .5, tv: 0, dark: 0, wake: 1.3, gel: 0, gr: 1, gg: .1, gb: .08, hr: 0, hg: 0, hb: 0, split: 0, lift: 1 };
    this.focus = { u: 0, v: 0, z: 2 };
    this.drag = { x: 0, y: 0 }; this.dragT = { x: 0, y: 0 };
    this.ptr = { x: 0, y: 0 }; this.ptrT = { x: 0, y: 0 }; this.torch = { x: .5, y: .5 };
    this.main = this.prog(VS, FS); this.post = this.prog(WV, WF); this.dust = this.prog(PV, PF);
    this.grid(); this.white = this.tex(); this.screen = this.tex();
    gl.bindTexture(gl.TEXTURE_2D, this.screen); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([8, 10, 16]));
    this.fbo = gl.createFramebuffer(); this.ft = this.tex();
    this.onframe = () => {}; this.last = 0; this.time = 0; this.slow = 0; this.scale = Math.min(devicePixelRatio || 1, tv ? 1 : 1.75);
    addEventListener('resize', () => this.size()); this.size();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; this.onlost?.(); });
    requestAnimationFrame(this.tick = this.tick.bind(this));
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); }
    return { p, u };
  }
  tex() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return t;
  }
  grid() {
    const gl = this.gl, gx = this.tvMode ? 160 : GX, gy = Math.round(gx * .58), v = [], ix = [];
    for (let y = 0; y <= gy; y++) for (let x = 0; x <= gx; x++) v.push(x / gx, y / gy);
    for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { const a = y * (gx + 1) + x, b = a + gx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); this.n = ix.length;
    this.qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const d = []; for (let i = 0; i < 90; i++) d.push(Math.random() - .5, Math.random() - .5, 1.1 + Math.random() * 1.6);
    this.db = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); this.dn = 90;
  }
  size() {
    const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight, gl = this.gl;
    this.w = w; this.h = h; this.cv.width = Math.round(w * this.scale); this.cv.height = Math.round(h * this.scale);
    gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, this.cv.width, this.cv.height, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ft, 0);
    this.rb ||= gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this.cv.width, this.cv.height); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  image(src) { return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; }); }
  upload(t, img, f) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f || gl.RGB, f || gl.RGB, gl.UNSIGNED_BYTE, img); }
  // small picture first so a room is never empty, full picture as soon as it lands
  load(id) {
    if (this.rooms.has(id)) return this.rooms.get(id).ready;
    const r = { id, used: performance.now() }; this.rooms.set(id, r);
    r.ready = Promise.all([this.image(`img/rooms/${id}-s.webp`), this.image(`img/depth/${id}.png`)]).then(([im, dp]) => {
      r.asp = im.width / im.height; r.tex = this.tex(); this.upload(r.tex, im); r.dep = this.tex(); this.upload(r.dep, dp, this.gl.LUMINANCE);
      const c = document.createElement('canvas'); c.width = 160; c.height = Math.round(160 / r.asp); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(dp, 0, 0, c.width, c.height);
      const px = x.getImageData(0, 0, c.width, c.height).data; r.z = (u, v) => { const i = (Math.min(c.height - 1, v * c.height | 0) * c.width + Math.min(c.width - 1, u * c.width | 0)) * 4; return 1 / (px[i] / 255 * (1 / NEAR - 1 / FAR) + 1 / FAR); };
      return r;
    });
    r.ready.catch(() => this.rooms.delete(id));
    return r.ready;
  }
  sharpen(id) { const r = this.rooms.get(id); if (!r || r.sharp) return; r.sharp = true; r.ready.then(() => this.image(`img/rooms/${id}.webp`)).then(async im => { try { await im.decode(); } catch {} if (this.rooms.get(id) === r) this.upload(r.tex, im); }).catch(() => { r.sharp = false; }); }
  trim() { const a = [...this.rooms.values()].filter(r => r !== this.room && r.tex).sort((x, y) => x.used - y.used); while (a.length > (this.tvMode ? 3 : 5)) { const r = a.shift(); this.gl.deleteTexture(r.tex); this.gl.deleteTexture(r.dep); this.rooms.delete(r.id); } }
  show(r, meta) { this.room = r; this.meta = meta; r.used = performance.now(); this.drag.x = this.dragT.x = meta.start?.[0] ?? 0; this.drag.y = this.dragT.y = meta.start?.[1] ?? 0; this.trim(); this.sharpen(r.id); }

  tween(props, ms, e = ease.io) {
    if (this.calm) ms = Math.min(ms, 1);
    return new Promise(done => { for (const k in props) this.tweens = this.tweens.filter(t => t.k !== k); let n = Object.keys(props).length; for (const k in props) this.tweens.push({ k, a: this.cam[k], b: props[k], t0: performance.now(), ms, e, done: () => --n || done() }); if (!n) done(); setTimeout(done, ms + 400); });
  }
  // visible slice of the photo, in photo heights
  frame() { const V = this.w / this.h, A = this.room.asp, hv = Math.min(1, A / V) / 1.07 / this.cam.zoom; return { V, A, hv, vw: hv * V }; }
  aim(x, y, side = 0) { const A = this.room.asp; this.focus = { u: (x / 100 - .5) * A, v: .5 - y / 100, z: this.room.z(x / 100, y / 100) }; this.side = side; }
  pose() {
    const { V, hv, vw } = this.frame(), f = this.focus, k = this.cam.k, A = this.room.asp;
    const c = [this.ptr.x * .045 + k * f.u * f.z, this.ptr.y * .03 + k * f.v * f.z, k * f.z];
    const e = (s, half, cc) => (s * half * FAR - cc) / (FAR - c[2]);
    const lx = [e(-1, A / 2, c[0]) + vw / 2, e(1, A / 2, c[0]) - vw / 2], ly = [e(-1, .5, c[1]) + hv / 2, e(1, .5, c[1]) - hv / 2];
    const cl = (x, [a, b]) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, x)), p = this.cam.follow ?? Math.min(1, k * 3.2);
    if (this.side) lx[1] += this.side * 2.2 * vw;
    const free = [this.drag.x, this.drag.y], aim = [f.u + (this.side || 0) * vw, f.v];
    const pan = [cl(free[0] * (1 - p) + aim[0] * p, lx), cl(free[1] * (1 - p) + aim[1] * p, ly)];
    if (k < .01) { this.dragT.x = cl(this.dragT.x, lx); this.dragT.y = cl(this.dragT.y, ly); }
    return this.P = { c, pan, zoom: 2 / hv, V };
  }
  project(x, y) {
    const A = this.room.asp, u = (x / 100 - .5) * A, v = .5 - y / 100, z = this.room.z(x / 100, y / 100), { c, pan, zoom, V } = this.P, w = z - c[2];
    if (w < .08) return null;
    return { x: (((u * z - c[0]) / w - pan[0]) * zoom / V * .5 + .5) * this.w, y: (.5 - ((v * z - c[1]) / w - pan[1]) * zoom * .5) * this.h };
  }
  tick(now) {
    requestAnimationFrame(this.tick);
    if (this.dead || document.hidden || this.paused || !this.room) { this.last = now; return; }
    const dt = Math.min(50, now - this.last); this.last = now; this.time += dt / 1000;
    // drop resolution when the device can't keep up
    if (dt > 30) this.slow++; else this.slow = Math.max(0, this.slow - .25); if (this.slow > 40 && this.scale > .75) { this.scale = Math.max(.75, this.scale * .8); this.slow = 0; this.size(); }
    for (const t of [...this.tweens]) { const p = Math.min(1, (now - t.t0) / t.ms); this.cam[t.k] = t.a + (t.b - t.a) * t.e(Math.max(0, p)); if (p >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.done(); } }
    const s = 1 - Math.exp(-dt / 160), i = this.calm ? 0 : 1;
    this.ptr.x += (this.ptrT.x + i * Math.sin(this.time * .21) * .35 - this.ptr.x) * s * .6; this.ptr.y += (this.ptrT.y + i * Math.sin(this.time * .17 + 1) * .3 - this.ptr.y) * s * .6;
    this.drag.x += (this.dragT.x - this.drag.x) * s * 1.6; this.drag.y += (this.dragT.y - this.drag.y) * s * 1.6;
    this.draw(); this.onframe(now);
  }
  draw() {
    const gl = this.gl, P = this.pose(), r = this.room, C = this.cam, warp = C.warp > .002 || C.fade < .999;
    gl.bindFramebuffer(gl.FRAMEBUFFER, warp ? this.fbo : null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(.02, .025, .04, 1); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const cam = u => { gl.uniform3fv(u.c, P.c); gl.uniform2fv(u.pan, P.pan); gl.uniform1f(u.asp, r.asp); gl.uniform1f(u.zoom, P.zoom); gl.uniform1f(u.view, P.V); gl.uniform1f(u.t, this.calm ? 1 : this.time % 1000); gl.uniform1f(u.dark, C.dark); };
    let m = this.main; gl.useProgram(m.p); cam(m.u);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, r.tex); gl.uniform1i(m.u.T, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, r.dep); gl.uniform1i(m.u.D, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.screen); gl.uniform1i(m.u.S, 2);
    const L = new Float32Array(12); (this.meta.fires || []).slice(0, 4).forEach((f, i) => L.set([f[0] / 100, f[1] / 100, f[2]], i * 3)); gl.uniform3fv(m.u.L, L);
    const q = this.meta.tv; gl.uniform4f(m.u.Q, ...(q ? [q[0], q[1], q[2] - q[0], q[3] - q[1]] : [0, 0, 0, 0])); gl.uniform1f(m.u.tv, C.tv); gl.uniform1f(m.u.wake, C.wake); gl.uniform1f(m.u.gel, C.gel); gl.uniform3f(m.u.G, C.gr, C.gg, C.gb); gl.uniform3f(m.u.G2, C.hr, C.hg, C.hb); gl.uniform1f(m.u.split, C.split); gl.uniform1f(m.u.lift, C.lift * (this.fx ? this.fx(this.time, C) : 1));
    gl.uniform2f(m.u.torch, this.torch.x * this.cv.width, (1 - this.torch.y) * this.cv.height); gl.uniform2f(m.u.px, this.cv.width, Math.min(this.cv.height, this.cv.width * 1.3));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0);
    if (!this.calm && !this.tvMode) { m = this.dust; gl.useProgram(m.p); cam(m.u); gl.uniform1f(m.u.dpr, this.scale); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, this.dn); gl.depthMask(true); gl.disable(gl.BLEND); }
    if (warp) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); m = this.post; gl.useProgram(m.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.uniform1i(m.u.T, 0); gl.uniform2f(m.u.o, C.ox, 1 - C.oy); gl.uniform1f(m.u.w, C.warp); gl.uniform1f(m.u.fade, C.fade); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
}
