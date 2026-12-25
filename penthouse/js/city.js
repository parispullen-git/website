import { MARKS, STK, Signs, Traffic, build, boards, sedan, trees, crossings, minimap } from './town.js?v=1224f';
// Charlotte by day, from real streets and building outlines (OpenStreetMap). Three ways to be in it:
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
const COMMON = `precision highp float;uniform vec3 eye;uniform float fogd;uniform vec4 car;const vec3 sun=vec3(-.4811,-.5613,.6733);
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
vec3 sky(vec3 d){float h=max(d.z,0.);vec3 c=mix(vec3(.83,.91,.96),vec3(.47,.72,.95),smoothstep(0.,.26,h));c=mix(c,vec3(.13,.42,.84),smoothstep(.16,.9,h));float s=max(dot(d,sun),0.);return c+vec3(1.,.84,.58)*(pow(s,7.)*.10+pow(s,90.)*.45);}
vec3 fog(vec3 c,vec3 p){vec3 d=p-eye;float l=length(d);return mix(vec3(.80,.89,.95),c,exp(-pow(l/fogd,1.5)));}
bool cut(vec3 p){if(car.w<.5||p.z<.4)return false;if(p.z<6.4&&car.z>.4&&length(p.xy-car.xy)<car.z)return true;vec3 a=vec3(car.xy,1.3)-eye;float t=dot(p-eye,a)/dot(a,a);if(t<0.||t>.93)return false;return length(p-eye-a*t)<1.9+.9*hash(floor(gl_FragCoord.xy/2.));}`;
const FLAT = `if(fl>0.){p.xy+=vec2(.7145,.8337)*p.z;p.z=0.;}`;
const SH = COMMON + `varying vec3 p;void main(){float l=length(p-eye);gl_FragColor=vec4(mix(vec3(1.),vec3(.52,.59,.74),exp(-pow(l/fogd,1.5))),1.);}`;
const BV = `attribute vec3 a;attribute vec4 b;uniform mat4 M;uniform float fl;varying vec3 p;varying float u,s,h;varying vec3 n;void main(){p=a;u=b.x;float g=b.y;h=b.z;s=b.w;n=g>9.?vec3(0.,0.,1.):vec3(cos(g),sin(g),0.);${FLAT}gl_Position=M*vec4(p,1.);}`;
const BF = COMMON + `varying vec3 p;varying float u,s,h;varying vec3 n;uniform vec4 pick;
vec3 stone(float k){return k<.17?vec3(.72,.40,.31):k<.32?vec3(.91,.85,.74):k<.47?vec3(.84,.82,.78):k<.62?vec3(.95,.94,.91):k<.74?vec3(.80,.60,.45):k<.86?vec3(.68,.74,.77):vec3(.93,.78,.55);}
vec3 town(vec3 r){if(r.z<0.)return mix(vec3(.80,.89,.95),vec3(.50,.66,.80),min(1.,-r.z*1.4));vec3 c=sky(r);float b=.05+.16*hash(vec2(floor(atan(r.y,r.x)*13.),3.));c=mix(c,vec3(.56,.68,.78),smoothstep(b+.012,b-.012,r.z)*.75);return mix(c,vec3(1.),smoothstep(.55,.8,ns(r.xy/(r.z+.16)*1.7))*.5*smoothstep(.08,.3,r.z));}
void main(){if(cut(p))discard;float d=length(p-eye),k=fract(s*13.7),j=fract(s*29.3);bool tower=h>42.?k>.16:h>15.?k>.58:false;vec3 base=stone(j),c;float l=max(dot(n,sun),0.);vec3 lit=vec3(.60,.65,.74)+vec3(.62,.54,.42)*l;
if(n.z>.5){if(h<8.5){vec3 r=j<.3?vec3(.45,.42,.41):j<.6?vec3(.60,.49,.41):j<.8?vec3(.69,.44,.35):vec3(.54,.57,.60);c=r*(.92+.12*hash(floor(p.xy/.8)))*lit;}
 else{c=(tower?vec3(.80,.84,.87):vec3(.86,.85,.82))*(.95+.07*hash(floor(p.xy/3.)))*lit;vec2 g=p.xy/6.,i=floor(g),f=abs(fract(g)-.5);float un=step(.80,hash(i+s*31.))*step(max(f.x,f.y),.33);c=mix(c,vec3(.62,.66,.70)*lit,un);if(k>.80&&h<60.)c=mix(c,vec3(.42,.66,.36)*lit,step(.35,ns(p.xy/5.+s*40.)));}}
else{vec3 v=normalize(eye-p);float fh=tower?3.9:3.3,fw=tower?1.7:2.9;vec2 g=vec2(u/fw,p.z/fh),id=floor(g),f=fract(g);float aa=smoothstep(180.,900.,d);
 if(tower){vec3 nn=normalize(n+vec3(hash(id+s*7.)-.5,hash(id+s*11.)-.5,hash(id+s*17.)-.5)*.045*(1.-aa));vec3 r=reflect(-v,nn);vec3 tint=j<.42?vec3(.66,.85,1.):j<.62?vec3(.62,.91,.93):j<.88?vec3(.86,.94,1.):vec3(.95,.84,.68);float fr=.52+.48*pow(1.-max(dot(nn,v),0.),3.);
  c=mix(tint*vec3(.34,.52,.68)*lit*1.12,town(r)*mix(vec3(1.),tint,.55),fr);c+=vec3(1.,.90,.70)*pow(max(dot(r,sun),0.),40.)*.9;float px=floor(u/(fw*4.)),pz=floor(p.z/(fh*3.));c*=1.+aa*(hash(vec2(px,pz)+s*7.)-.5)*.20;float line=max(step(f.x,.06),step(f.y,.10)),band=step(f.y,.24)*(1.-line);c=mix(c,c*.80+vec3(.04,.06,.08),band*(1.-aa)*.7);c=mix(c,mix(vec3(.90,.94,.97)*lit,c,.35),line*(1.-aa)*.65);
  if(j>.5){float rib=step(.80,fract(u/(fw*5.)));c=mix(c,vec3(.93,.95,.96)*lit,rib*.85);}float crown=smoothstep(4.6,4.2,h-p.z);c=mix(c,vec3(.95,.97,.98)*lit,crown);if(h>95.)c=mix(c,vec3(.35,.82,1.)*1.25,step(h-p.z,6.4)*step(5.2,h-p.z));}
 else{c=base*lit;float win=smoothstep(.16,.20,f.x)*smoothstep(.84,.80,f.x)*smoothstep(.26,.30,f.y)*smoothstep(.84,.80,f.y)*step(p.z,h-.9)*step(.4,p.z);if(h<8.5)win*=step(.45,hash(id+s*5.));vec3 w=mix(vec3(.24,.36,.47),town(reflect(-v,n)),.55);w=mix(w,vec3(.98,.95,.88),step(.86,hash(id+s*3.))*.5);c=mix(c,mix(w,c,.0),win*mix(1.,.62,aa));c*=1.-.10*step(f.y,.05)*(1.-aa);c=mix(c,vec3(.96,.95,.92)*lit,step(h-p.z,.7)*step(8.5,h));}
 if(h>9.){float bay=floor(u/7.),q=fract(u/7.);float shop=step(p.z,3.3)*step(.05,q)*step(q,.95);vec3 gl=mix(vec3(.30,.40,.46),vec3(1.,.90,.70),.25+.45*hash(vec2(bay,s*9.)));c=mix(c,gl*(.75+.25*town(reflect(-v,n))),shop*.9);float aw=step(3.3,p.z)*step(p.z,4.3)*step(.04,q)*step(q,.96);float y=hash(vec2(bay,s*51.));vec3 a=y<.25?vec3(.05,.13,.27):y<.45?vec3(.78,.18,.16):y<.62?vec3(.02,.46,.46):y<.8?vec3(.95,.70,.22):vec3(.96,.94,.88);a=mix(a,vec3(.98),step(.5,fract(u/.9))*step(y,.45));c=mix(c,a*lit,aw*step(.34,hash(vec2(bay,s*23.)))*(1.-aa));}
 c*=mix(.80,1.,smoothstep(0.,7.,p.z));}
if(pick.w>0.){float q=length(p.xy-pick.xy);c=mix(c,mix(c,vec3(1.,.83,.42),.55),smoothstep(pick.w,pick.w*.5,q));}
gl_FragColor=vec4(fog(c,p),1.);}`;
const RV = `attribute vec3 a;attribute vec4 b;uniform mat4 M;uniform float wide,ex;varying vec3 p;varying vec4 q;void main(){float w=b.z*.5;vec2 n=vec2(cos(b.w),sin(b.w));float s=sign(b.x);p=vec3(a.xy+n*s*(w+ex+wide*(a.z<1.5?1.7:a.z<4.5?1.:.45)),0.);q=vec4(b.x*(1.+(wide+ex)/w),b.y,b.z,a.z);gl_Position=M*vec4(p,1.);}`;
const RF = COMMON + `varying vec3 p;varying vec4 q;uniform float over,walk;
void main(){float w=q.z*.5,x=q.x*w,k=q.w,d=length(p-eye);vec3 c;if(walk>.5){c=mix(vec3(.86,.85,.82)*(.97+.05*hash(floor(p.xy/1.6))),vec3(.62,.67,.70),over);gl_FragColor=vec4(fog(c,p),1.);return;}
float n=1.-smoothstep(60.,420.,d);c=vec3(.40,.42,.45)*(.97+.05*ns(p.xy*1.5));float e=abs(abs(x)-w+.45);c=mix(c,vec3(.96),smoothstep(.17,.07,e)*n*(k<4.5?.9:.35));
float dash=step(.5,fract(q.y/9.)),two=step(k,4.5);c=mix(c,vec3(.98,.77,.20),smoothstep(.17,.07,abs(abs(x)-.16))*two*n*step(1.5,k));c=mix(c,vec3(.97),smoothstep(.14,.06,abs(abs(x)-3.5))*dash*step(5.2,w)*n);
vec3 map=k<.5?vec3(.98,.86,.58):mix(vec3(1.),vec3(.97,.97,.95),step(4.5,k));c=mix(c,map,over);gl_FragColor=vec4(fog(c,p),1.);}`;
const GV = `attribute vec3 a;uniform mat4 M;varying vec3 p;varying float k;void main(){p=vec3(a.xy,0.);k=a.z;gl_Position=M*vec4(p,1.);}`;
const GF = COMMON + `varying vec3 p;varying float k;uniform float t;void main(){float r=length(p.xy),n=ns(p.xy/9.),f=ns(p.xy/70.);vec3 c=mix(vec3(.83,.83,.79),vec3(.62,.78,.48)+f*.08,smoothstep(700.,1500.,r+f*500.));c*=.95+n*.07;if(k>.5)c=mix(vec3(.47,.72,.36),vec3(.56,.79,.42),n);if(k>1.5){vec3 v=normalize(p-eye);float w=ns(p.xy/5.+t*.5)*.5+ns(p.xy/2.2-t*.7)*.5;c=mix(vec3(.18,.50,.72),sky(vec3(v.xy,abs(v.z))),.45)+step(.80,w)*.18;}gl_FragColor=vec4(fog(c,p),1.);}`;
const KV = `attribute vec2 a;uniform mat4 M;varying vec3 p;void main(){p=vec3(a,0.);gl_Position=M*vec4(p,1.);}`;
const KF = COMMON + `varying vec3 p;void main(){float d=length(p-eye);float a=.92*(1.-smoothstep(160.,600.,d));gl_FragColor=vec4(fog(vec3(.97),p)*a,a);}`;
const SV = `attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,1.,1.);}`;
const SF = COMMON + `varying vec2 v;uniform vec3 X,Y,Z;uniform float t;void main(){vec3 d=normalize(X*v.x+Y*v.y+Z);vec3 c=sky(d);if(d.z>.015){vec2 q=d.xy/(d.z+.10)*1.15+t*.006;float n=ns(q)*.55+ns(q*2.3+4.)*.28+ns(q*5.1)*.17;float m=smoothstep(.52,.74,n)*smoothstep(.015,.16,d.z);c=mix(c,mix(vec3(.86,.91,.96),vec3(1.),smoothstep(.55,.85,n)),m*.9);}gl_FragColor=vec4(mix(vec3(.80,.89,.95),c,smoothstep(-.02,.10,d.z)),1.);}`;
const CV = `attribute vec3 a;attribute vec3 n;attribute vec3 m;uniform mat4 M;uniform vec4 at;uniform float spin,steer,fl;varying vec3 p,N,m2,l;
void main(){vec3 q=a,nn=n;m2=m;l=a;if(m.y>.5){float s=m.y>1.5?1.:-1.;float r=m.z;vec2 o=q.xz-vec2(s*1.24,.345);float t=-spin;o=vec2(o.x*cos(t)-o.y*sin(t),o.x*sin(t)+o.y*cos(t));q.x=o.x+s*1.24;q.z=o.y+.345;if(s>0.){vec2 w=vec2(q.x-1.24,q.y-r);w=vec2(w.x*cos(steer)-w.y*sin(steer),w.x*sin(steer)+w.y*cos(steer));q.xy=w+vec2(1.24,r);}}
p=vec3(at.xy+vec2(q.x*at.z-q.y*at.w,q.x*at.w+q.y*at.z),q.z*length(at.zw));N=vec3(vec2(nn.x*at.z-nn.y*at.w,nn.x*at.w+nn.y*at.z)/length(at.zw),nn.z);${FLAT}gl_Position=M*vec4(p,1.);}`;
const CF = COMMON + `varying vec3 p,N,m2,l;uniform float brake,roll;
void main(){vec3 n=normalize(N),v=normalize(eye-p);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float fr=pow(1.-max(dot(n,v),0.),4.),k=m2.x,li=.55+.75*max(dot(n,sun),0.);vec3 c;
vec3 env=r.z>0.?sky(r):vec3(.36,.38,.40);float st=smoothstep(.55,.9,sin((p.x*.12+p.y*.1+r.x*2.+r.y*2.+roll*.05)*3.))*smoothstep(.45,.05,r.z)*step(0.,r.z);env=mix(env,vec3(.45,.55,.64),st*.7);
if(k<.5){c=vec3(.022,.062,.19)*li*1.5+env*(.16+.6*fr);c+=vec3(1.,.93,.8)*pow(max(dot(r,sun),0.),60.)*.9;}
else if(k<1.5){c=vec3(.03,.045,.06)+env*(.32+.6*fr);}
else if(k<2.5){c=vec3(.05)*li+env*.03;}
else if(k<3.5){c=vec3(.42,.43,.45)*li+env*.55;}
else if(k<4.5){c=vec3(.80,.05,.04)*(.75+brake*.6)+vec3(.35,.1,.05)*brake;}
else{c=vec3(1.,.97,.90);}
gl_FragColor=vec4(fog(c,p),1.);}`;
const PV = `attribute vec3 a;attribute vec4 b;uniform mat4 M;uniform vec3 eye;varying float k,y,g;void main(){float d=distance(a,eye);float w=clamp(d*.0014,.12,30.);vec2 s=normalize(vec2(-(a.y-eye.y),a.x-eye.x));vec3 q=a+vec3(s*b.x*w,b.y*max(clamp(d*.09,24.,800.),b.w));k=b.z;y=b.y;g=b.x;gl_Position=M*vec4(q,1.);}`;
const PF = `precision highp float;varying float k,y,g;void main(){vec3 c=k>1.5?vec3(.75,.52,.14):k>.5?vec3(.10,.50,.46):vec3(.04,.09,.17);float a=(1.-smoothstep(.6,1.,abs(g)))*.92;gl_FragColor=vec4(c*a,a);}`;
const LV = `attribute vec4 a;uniform mat4 M;uniform float w;varying vec3 p;varying float x,u;void main(){float s=a.z>100.?1.:-1.;float an=a.z>100.?a.z-200.:a.z;p=vec3(a.xy+vec2(cos(an),sin(an))*s*w,0.);x=s;u=a.w;gl_Position=M*vec4(p,1.);}`;
const LF = COMMON + `varying vec3 p;varying float x,u;uniform float t,w;void main(){float e=smoothstep(1.,.9,abs(x));float g=max(9.,w*5.),f=fract((u+abs(x)*w-t*7.)/g);vec3 c=mix(vec3(.08,.42,.96),vec3(1.),step(f,.20)*step(abs(x),.62));c=mix(c,vec3(1.),step(.84,abs(x)));gl_FragColor=vec4(fog(c,p)*e,e);}`;
const MV = `attribute vec3 a,n;attribute vec4 c;uniform mat4 M;uniform vec4 at;uniform vec3 tint;uniform float fl;varying vec3 p,N;varying vec4 q;void main(){float k=length(at.zw);p=vec3(at.xy+vec2(a.x*at.z-a.y*at.w,a.x*at.w+a.y*at.z),a.z*k);N=vec3(vec2(n.x*at.z-n.y*at.w,n.x*at.w+n.y*at.z)/k,n.z);q=vec4(c.r<0.?tint:c.rgb,c.a);${FLAT}gl_Position=M*vec4(p,1.);}`;
const MF = COMMON + `varying vec3 p,N;varying vec4 q;void main(){if(cut(p))discard;vec3 n=normalize(N),v=normalize(eye-p);if(dot(n,v)<0.)n=-n;float l=max(dot(n,sun),0.);vec3 c=q.rgb*(vec3(.60,.65,.74)+vec3(.62,.54,.42)*l);if(q.a>1.9)c=q.rgb*1.12;else if(q.a>0.){vec3 r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),3.);vec3 e=r.z>0.?sky(r):vec3(.45,.49,.52);c=mix(c,e,min(.85,q.a*(.22+.55*f)));c+=vec3(1.,.93,.8)*pow(max(dot(r,sun),0.),50.)*.5*q.a;}gl_FragColor=vec4(fog(c,p),1.);}`;
const TV_ = `attribute vec3 a,b;uniform mat4 M;uniform vec3 X,Y;varying vec3 p;varying vec2 q;varying float k,up;void main(){float y=b.y<0.?-1.45:1.;vec3 c=vec3(a.xy,a.z*1.35);p=c+(X*b.x+Y*y)*a.z;q=vec2(b.x,y);k=b.z;up=Y.z;gl_Position=M*vec4(p,1.);}`;
const TF = COMMON + `varying vec3 p;varying vec2 q;varying float k,up;uniform vec3 X,Y,Z;void main(){float d=length(p-eye);if(d<8.||cut(p))discard;float an=atan(q.y,q.x),r=length(q)*(1.+.09*sin(an*5.+k*40.)+.05*sin(an*11.+k*90.));vec3 c;float a;
if(r<1.){vec3 n=normalize(X*q.x+Y*q.y+Z*sqrt(max(0.,1.-r*r)));float l=dot(n,sun)*.5+.5;l+=(ns(q*4.+k*50.)-.5)*.32;vec3 g=k<.5?vec3(.33,.62,.25):k<.85?vec3(.44,.70,.28):vec3(.24,.52,.30);c=g*mix(.55,1.32,smoothstep(.1,1.,l));a=smoothstep(1.,.93,r);if(a<.3)discard;}else{if(abs(q.x)>.075||q.y>0.||up<.55)discard;c=vec3(.46,.35,.26);a=1.;}gl_FragColor=vec4(fog(c,p),a);}`;
const TSV = `attribute vec3 a,b;uniform mat4 M;varying vec3 p;varying vec2 q;void main(){q=b.xy;p=vec3(a.xy+vec2(.7145,.8337)*a.z*1.3+b.xy*a.z*1.05,0.);gl_Position=M*vec4(p,1.);}`;
const TSF = SH.replace('varying vec3 p;', 'varying vec3 p;varying vec2 q;').replace('void main(){', 'void main(){if(dot(q,q)>1.)discard;');
const XV = `attribute vec3 a;attribute vec2 b;uniform mat4 M;varying vec3 p;varying vec2 v;void main(){p=a;v=b;gl_Position=M*vec4(a,1.);}`;
const XF = COMMON + `varying vec3 p;varying vec2 v;uniform sampler2D T;void main(){if(!gl_FrontFacing||cut(p))discard;gl_FragColor=vec4(fog(texture2D(T,v).rgb,p),1.);}`;

export class City {
  constructor(cv, { tv = false, calm = false } = {}) {
    this.cv = cv; this.tv = tv; this.calm = calm; const gl = this.gl = cv.getContext('webgl', { antialias: !tv, alpha: false, stencil: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl');
    this.u32 = gl.getExtension('OES_element_index_uint');
    this.P = {}; for (const [k, v, f] of [['b', BV, BF], ['r', RV, RF], ['g', GV, GF], ['s', SV, SF], ['c', CV, CF], ['p', PV, PF], ['l', LV, LF], ['k', KV, KF], ['m', MV, MF], ['t', TV_, TF], ['x', XV, XF], ['bs', BV, SH], ['cs', CV, SH], ['ms', MV, SH], ['ts', TSV, TSF]]) this.P[k] = this.prog(v, f);
    this.cam = { x: 0, y: -300, z: 0, dist: 4200, yaw: -.5, pitch: .72 }; this.goal = { ...this.cam }; this.car = { x: 0, y: 0, a: 0, v: 0, steer: 0, spin: 0 }; this.mode = 'map'; this.keys = {}; this.scale = Math.min(devicePixelRatio || 1, tv ? 1.4 : 1.5); this.pick = null; this.slow = 0; this.time = 0;
    this.tick = this.tick.bind(this); this.cutR = 0; this.pics = new Map(); this.touch = matchMedia('(hover:none)').matches;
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
    this.buildings(new Int32Array(raw(d.bh)), new Uint8Array(raw(d.bn)), new Int16Array(raw(d.bd))); await breathe(); this.ground(d.g); this.body(); await breathe();
    const T = build(this.found, tri, getComputedStyle(document.body).fontFamily); this.signs = T.signs; this.mb = { b: this.buf(T.mesh), n: T.mesh.length / 10 }; const k = crossings(this, this.tv); this.kb = { b: this.buf(k), n: k.length / 2 }; const s = sedan(); this.sb = { b: this.buf(s), n: s.length / 10 }; this.traffic = new Traffic(this, this.tv ? 10 : this.touch ? 30 : 46); this.wood = d.g;
    const near = this.nearest(-15, 20, 4); Object.assign(this.car, { x: near.x, y: near.y, a: near.a });
  }
  // every place in the guide gets a board on the pavement with its name and picture
  dress(V) {
    const S = this.signs, m = boards(V, S, (x, y) => this.nearest(x, y, 5.5), (x, y) => this.fine.has(Math.floor(x) * 60000 + Math.floor(y))), gl = this.gl; this.bb = { b: this.buf(m), n: m.length / 10 }; const w = trees(this, this.wood, V.map(v => v.board || v), this.tv); this.tb = { b: this.buf(w), n: w.length / 6 };
    const tex = c => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
    this.xa = { t: tex(S.A), b: this.buf(new Float32Array(S.va)), n: S.va.length / 5 }; this.xb = { t: tex(S.B), b: this.buf(new Float32Array(S.vb)), n: S.vb.length / 5 };
    const P = { va: [] }, one = [0, 0, 1, 1]; this.shown = V.filter(v => v.board && v.img); this.shown.forEach(v => Signs.prototype.hang.call(P, 0, one, v.board.x, v.board.y, 5.8 - (1 - v.board.z) * 1.2 - 3.6 * v.board.z, 6 * v.board.z, 3.6 * v.board.z, v.board.an)); this.xp = this.buf(new Float32Array(P.va));
  }
  picture(v) { // fetched as you get close, a few kept
    const h = this.pics.get(v.img); if (h) { h.at = this.time; return h.t; } const e = { t: null, at: this.time }; this.pics.set(v.img, e); const im = new Image(); im.onload = () => { const gl = this.gl, c = document.createElement('canvas'); c.width = 512; c.height = 307; const s = Math.max(512 / im.width, 307 / im.height); c.getContext('2d').drawImage(im, 256 - im.width * s / 2, 153 - im.height * s / 2, im.width * s, im.height * s); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q); e.t = t; }; im.src = `img/city/${v.img}.webp`;
    if (this.pics.size > 16) { let o = null, k = null; for (const [i, p] of this.pics) if (p.t && (!o || p.at < o.at)) { o = p; k = i; } if (o) { this.gl.deleteTexture(o.t); this.pics.delete(k); } } return null;
  }
  cell(x, y) { return (Math.floor(x / 5) + 4000) * 8000 + Math.floor(y / 5) + 4000; }
  // to the metre around each address, so its board never stands in a wall
  close(P) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (const v of this.venues) { const a = Math.max(x0, v[0] - 60), b = Math.min(x1, v[0] + 60), c = Math.max(y0, v[1] - 60), d = Math.min(y1, v[1] + 60); if (a > b || c > d) continue; for (let y = Math.floor(c) + .5; y < d; y++) for (let x = Math.floor(a) + .5; x < b; x++) { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; if (q) this.fine.add(Math.floor(x) * 60000 + Math.floor(y)); } } }
  cover(P, x, y) { this.close(P); if (Math.hypot(x, y) > 3200 && !this.venues.some(v => Math.abs(v[0] - x) < 320 && Math.abs(v[1] - y) < 320)) return; let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let r = Math.floor(y0 / 5) * 5 + 2.5; r < y1; r += 5) { if (r < y0) continue; const X = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] > r) !== (b[1] > r)) X.push(a[0] + (r - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let q = Math.floor(X[i] / 5) * 5 + 2.5; q < X[i + 1]; q += 5) if (q > X[i]) this.cov.add(this.cell(q, r)); } }
  buildings(H, N, D) { // grouped in squares so only what is near gets drawn, towers always
    const S = 600, G = new Map(); let k = 0; this.blocks = []; this.solid = []; this.cov = new Set(); this.fine = new Set(); this.found = new Map(); const custom = new Set(MARKS.flatMap(m => m.gone).concat(STK.gone)), raised = new Set([...STK.gone, ...MARKS[2].gone]);
    for (let i = 0; i < N.length; i++) {
      const n = N[i], h = H[i * 3 + 2] / 10; let x = H[i * 3], y = H[i * 3 + 1]; const P = [[x / 10, y / 10]]; for (let j = 1; j < n; j++) { x += D[k++]; y += D[k++]; P.push([x / 10, y / 10]); }
      let A = 0, cx = 0, cy = 0; for (let j = 0; j < n; j++) { const a = P[j], b = P[(j + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; cx += a[0]; cy += a[1]; } A /= 2; cx /= n; cy /= n; if (this.tv && A < 110) continue; const z = raised.has(i) ? 7 : 0; if (custom.has(i)) this.found.set(i, P); if (!z) this.cover(P, cx, cy); if (custom.has(i) && !z) continue;
      if (h > 9) this.solid.push([cx, cy, h, Math.sqrt(A / Math.PI)]); const key = h > 45 ? 'tall' : Math.floor(cx / S) + ',' + Math.floor(cy / S); let g = G.get(key); if (!g) G.set(key, g = { v: [], i: [], x: 0, y: 0, c: 0, tall: key === 'tall' }); g.x += cx; g.y += cy; g.c++; const s = (i * .6180339) % 1; let u = 0;
      for (let j = 0; j < n; j++) { const a = P[j], b = P[(j + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(-(b[0] - a[0]), b[1] - a[1]), o = g.v.length / 7; g.v.push(a[0], a[1], z, u, an, h, s, b[0], b[1], z, u + L, an, h, s, b[0], b[1], h, u + L, an, h, s, a[0], a[1], h, u, an, h, s); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); u += L; }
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
    this.land = []; for (const g of G) { const q = { k: g[0], P: [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; for (let i = 1; i < g.length; i += 2) { q.P.push([g[i], g[i + 1]]); q.x0 = Math.min(q.x0, g[i]); q.x1 = Math.max(q.x1, g[i]); q.y0 = Math.min(q.y0, g[i + 1]); q.y1 = Math.max(q.y1, g[i + 1]); } this.land.push(q); } const v = [], B = 60000; v.push(-B, -B, 0, B, -B, 0, B, B, 0, -B, -B, 0, B, B, 0, -B, B, 0);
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
    const v = []; for (const p of list) for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) v.push(p.cx ?? p.x, p.cy ?? p.y, 0, x, y, p.mark || p.path ? 2 : p.done ? 1 : 0, p.high || 0);
    if (this.pb) this.gl.deleteBuffer(this.pb.b); this.pb = { b: this.buf(new Float32Array(v)), n: v.length / 7 };
  }

  /* ---------- streets ---------- */
  nearest(x, y, max = 6) { let best = null, bd = 1e9; for (let r = 0; r <= 6 && !(best && r > 1); r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const L = this.seg.get((Math.floor(x / 100) + i) + ',' + (Math.floor(y / 100) + j)); if (L) for (const s of L) { if (s.c > max || max < 6 && s.c === 0) continue; const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy), 0, 1), px = s.ax + dx * t, py = s.ay + dy * t, d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = { x: px, y: py, a: Math.atan2(dy, dx), d, s, t }; } } } return best; }
  route(x, y) {
    const A = this.nearest(this.car.x, this.car.y), B = this.nearest(x, y, 5.5); if (!A || !B) return null; const n = this.adj.length, D = new Float64Array(n).fill(1e12), F = new Int32Array(n).fill(-1), W = new Int32Array(n).fill(-1), H = [], X = this.X;
    const up = (c, i) => { let k = H.length; H.push([c, i]); while (k) { const p = (k - 1) >> 1; if (H[p][0] <= c) break; H[k] = H[p]; k = p; } H[k] = [c, i]; }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[k] = H[c]; k = c; } H[k] = l; } return r; };
    if (A.s === B.s && (!A.s.one || B.t >= A.t)) return this.line([[this.car.x, this.car.y, -1], [B.x, B.y, A.s.i]]);
    const st = (i, w) => { D[i] = w; up(w, i); }, back = Math.abs(turn(this.car.a, A.a)) < 1.6; st(A.s.b, A.s.one || back ? 0 : 6); if (!A.s.one) st(A.s.a, back ? 6 : 0); W[A.s.a] = W[A.s.b] = A.s.i;
    const ends = B.s.one ? [B.s.a] : [B.s.a, B.s.b]; let end = -1; while (H.length) { const [c, i] = pop(); if (c > D[i]) continue; if (ends.includes(i)) { end = i; break; } const L = this.adj[i]; for (let q = 0; q < L.length; q += 3) { const w = c + L[q + 1]; if (w < D[L[q]]) { D[L[q]] = w; F[L[q]] = i; W[L[q]] = L[q + 2]; up(w, L[q]); } } }
    if (end < 0) return null; const P = [[B.x, B.y, B.s.i]]; for (let i = end; i >= 0; i = F[i]) P.push([X[i * 2] / 10, X[i * 2 + 1] / 10, W[i]]); P.push([this.car.x, this.car.y, -1]); P.reverse(); return this.line(P);
  }
  line(P) { // evens out the points and works out the turns
    const Q = [P[0]]; for (const p of P) { const l = Q[Q.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5) Q.push(p); } const len = [0]; for (let i = 1; i < Q.length; i++) len.push(len[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    const r = { P: Q, len, total: len[len.length - 1], s: 0, turns: [] }, name = i => i < 0 ? '' : this.names[this.M[i + 3]] || ''; let last = -99;
    for (let i = 1; i + 1 < Q.length; i++) { const s = len[i]; if (s < 12 || s - last < 26) continue; const h = (a, b) => { const p = this.along(r, a), q = this.along(r, b); return Math.atan2(q[1] - p[1], q[0] - p[0]); }, d = turn(h(s - 16, s - 3), h(s + 3, s + 16)); if (Math.abs(d) < .6) continue; let to = ''; for (let j = i + 1; j < Q.length && len[j] < s + 70 && !to; j++) to = name(Q[j][2]); r.turns.push({ s, d, to }); last = s; } return r;
  }
  along(r, s) { s = clamp(s, 0, r.total); let a = 0, b = r.len.length - 1; while (b - a > 1) { const m = (a + b) >> 1; r.len[m] <= s ? a = m : b = m; } const t = (s - r.len[a]) / (r.len[b] - r.len[a] || 1), p = r.P[a], q = r.P[b] || p; return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; }
  go(x, y, done, auto = true) { // the car can drive itself; when the person steers, the line stays as the guide
    const r = this.route(x, y); if (!r || r.total < 12) { this.trip = null; done?.(); return null; } r.x = x; r.y = y; r.rush = Math.max(1, r.total / 42 / 24); return this.follow(r, done, auto);
  }
  through(path, done) { const r = this.line([[this.car.x, this.car.y, -1], ...path.map(p => [...p, -1])]); r.hall = 1; r.rush = 1; r.turns = []; return this.follow(r, done, true); }
  follow(r, done, auto) { r.done = done; r.auto = auto; r.lost = 0; this.trip = r; const O = r.P.map(() => [0, 0, 0]); for (let i = 0; i + 1 < r.P.length; i++) { const a = r.P[i], b = r.P[i + 1], w = b[2], h = Math.atan2(b[1] - a[1], b[0] - a[0]), o = w < 0 || this.M[w + 1] & 8 ? 0 : Math.min(this.M[w + 2] * .24, 4); for (const j of [i, i + 1]) { O[j][0] += Math.sin(h) * o; O[j][1] -= Math.cos(h) * o; O[j][2]++; } } const G = r.P.map((p, i) => i ? [p[0] + O[i][0] / O[i][2], p[1] + O[i][1] / O[i][2]] : p), v = []; // drawn in the lane the car uses
    for (let i = 0; i + 1 < G.length; i++) { const a = G[i], b = G[i + 1], an = Math.atan2(b[0] - a[0], -(b[1] - a[1])), k = i ? .6 : 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L * k, dy = (b[1] - a[1]) / L * k; for (const [p, s, e] of [[a, 0, 0], [a, 1, 0], [b, 1, 1], [a, 0, 0], [b, 1, 1], [b, 0, 1]]) v.push(p[0] + (e ? dx : -dx), p[1] + (e ? dy : -dy), s ? an + 200 : an, r.len[i + e]); } if (this.lb) this.gl.deleteBuffer(this.lb.b); this.lb = { b: this.buf(new Float32Array(v)), n: v.length / 4 }; return r; }
  take() { if (this.trip?.auto) { this.trip.auto = false; if (this.trip.hall) this.trip = null; } }
  resume() { const t = this.trip; if (t) this.go(t.x, t.y, t.done, true); }
  stop() { this.trip = null; }
  skip() { const t = this.trip; if (!t) return; t.s = t.total; const p = this.along(t, t.total), q = this.along(t, t.total - 6); this.car.x = p[0]; this.car.y = p[1]; this.car.a = Math.atan2(p[1] - q[1], p[0] - q[0]); t.auto = true; }
  street() { const n = this.nearest(this.car.x, this.car.y); return n ? this.names[this.M[n.s.i + 3]] : ''; }

  /* ---------- each frame ---------- */
  drive(dt) {
    const c = this.car, k = this.keys; c.brake = 0; let t = this.trip;
    const bendAt = t => { const h = s => { const a = this.along(t, s - 4), b = this.along(t, s + 4); return Math.atan2(b[1] - a[1], b[0] - a[0]); }; let bend = 0; for (const f of [10, 22, 38]) bend = Math.max(bend, Math.abs(turn(h(t.s), h(t.s + f)))); return [bend, h(t.s)]; };
    if (t && t.auto) {
      const left = t.total - t.s; if (left <= .5) { c.v = 0; const d = t.done; this.trip = null; d?.(); return; }
      const [bend, hd] = bendAt(t), n = this.nearest(c.x, c.y), top = t.hall ? (t.total > 110 ? 15 : 10) : [30, 26, 21, 19, 17, 14, 16][n?.s.c ?? 5], want = Math.min(mix(top, 6.5, clamp(bend / 1.2, 0, 1)), Math.sqrt(2 * 5 * left) + .6); if (want < c.v - 1.5) c.brake = 1; c.v += clamp(want - c.v, -14 * dt, 8 * dt);
      t.s = Math.min(t.total, t.s + c.v * dt * mix(1, t.rush, clamp(Math.min(t.s, left) / 260, 0, 1))); const p = this.along(t, t.s), q = this.along(t, t.s + 5 + c.v * .32), a = Math.atan2(q[1] - p[1], q[0] - p[0]), w = t.hall ? 0 : Math.min((n?.s.w ?? 8) * .24, 4) * clamp(left / 25, .3, 1), lx = Math.sin(hd) * (n?.s.one ? 0 : w), ly = -Math.cos(hd) * (n?.s.one ? 0 : w);
      this.off ||= [0, 0]; const s = 1 - Math.exp(-dt * 3); this.off[0] += (lx - this.off[0]) * s; this.off[1] += (ly - this.off[1]) * s; if (left > 6) { const d = turn(c.a, a); c.a += d * (1 - Math.exp(-dt * 6)); c.steer += (clamp(d * 2.2, -.55, .55) - c.steer) * s; } c.x = p[0] + this.off[0]; c.y = p[1] + this.off[1]; this.wild = 0;
    } else {
      const g = k.up || 0, b = k.down || 0, st = k.steer ?? ((k.left || 0) - (k.right || 0)); let helm = null, cap = 99;
      if (t) { // keep our place on the line, and find a new one when we have wandered off it
        let bd = 1e9, bs = t.s; for (let s = Math.max(0, t.s - 24); s <= Math.min(t.total, t.s + 90); s += 3) { const p = this.along(t, s), d = Math.hypot(p[0] - c.x, p[1] - c.y); if (d < bd) { bd = d; bs = s; } } t.s = bs; const left = t.total - bs, e = t.P[t.P.length - 1];
        if (left < 9 || Math.hypot(e[0] - c.x, e[1] - c.y) < 13) { const d = t.done; this.trip = null; c.v *= .3; d?.(); return; }
        t.lost = bd > 30 ? t.lost + dt : 0; if (t.lost > 1.1) { const o = t; t = this.go(o.x, o.y, o.done, false); if (!this.trip) return; }
        else if (!st && bd < 26) { const [bend, hd] = bendAt(t), n = this.nearest(c.x, c.y), w = n && !n.s.one ? Math.min(n.s.w * .22, 3.6) : 0, q = this.along(t, t.s + 8 + Math.abs(c.v) * .5); helm = Math.atan2(q[1] - Math.cos(hd) * w - c.y, q[0] + Math.sin(hd) * w - c.x); cap = mix(34, 7.5, clamp(bend / 1.2, 0, 1)); }
      }
      c.v += (g * 11 - b * (c.v > .5 ? 24 : 6) - c.v * (g ? .18 : .5)) * dt; if (c.v > cap) c.v += (cap - c.v) * (1 - Math.exp(-dt * 3.5)); if (this.wild && c.v > 15) c.v += (15 - c.v) * (1 - Math.exp(-dt * 2)); c.v = clamp(c.v, -6, 33); if (!g && !b && Math.abs(c.v) < .25) c.v = 0; c.brake = b && c.v > .5 ? 1 : 0;
      const n = this.nearest(c.x, c.y), m = n ? Math.max(2.4, n.s.w / 2 - .4) : 0; let d = n ? turn(c.a, n.a) : 0; if (Math.abs(d) > 1.5708) d = turn(c.a, n.a + Math.PI); // the angle to the street
      if (st) c.a += 0; else if (c.v > .6) { let e = 0; if (helm != null) e = turn(c.a, helm); else if (n && n.d > m && n.d < 40) { const r = c.a + d; e = turn(c.a, Math.atan2(n.y + Math.sin(r) * 14 - c.y, n.x + Math.cos(r) * 14 - c.x)); } else if (n && Math.abs(d) < .6) e = d; c.a += e * (1 - Math.exp(-dt * (helm != null ? Math.min(4.5, .5 + c.v * .35) : 2.6))); c.steer += (clamp(e * 1.6, -.5, .5) - c.steer) * (1 - Math.exp(-dt * 5)); }
      if (st || c.v <= .6) c.steer += (st * mix(.62, .1, clamp(Math.abs(c.v) / 38, 0, 1)) - c.steer) * (1 - Math.exp(-dt * 7)); if (st || c.v < 0) c.a += Math.tan(c.steer) / 2.5 * c.v * dt;
      let nx = c.x + Math.cos(c.a) * c.v * dt, ny = c.y + Math.sin(c.a) * c.v * dt; const f = this.nearest(nx, ny);
      if (f) { const w = Math.max(2.4, f.s.w / 2 - .4); if (f.d <= w) this.wild = 0; else if (!this.wild) { if (st && Math.abs(d) > .42) this.wild = 1; else { const q = (f.d - w) / f.d; nx += (f.x - nx) * q; ny += (f.y - ny) * q; } } } // lean on the curb and it holds you, turn into it and you are over it
      c.x = nx; c.y = ny; this.off = [0, 0];
    }
    const by = f => this.cov.has(this.cell(c.x + Math.cos(c.a) * f, c.y + Math.sin(c.a) * f)), on = this.wild || this.trip?.hall; this.cutR += ((on && (by(0) || by(8) || by(-6)) ? 10 : 0) - this.cutR) * (1 - Math.exp(-dt * 7));
    c.spin += c.v * dt / .345; c.roll = (c.roll || 0) + c.v * dt;
  }
  fly(g, ms = 2200) { this.from = { ...this.cam }; this.to = { ...this.cam, ...g }; this.to.yaw = this.cam.yaw + turn(this.cam.yaw, this.to.yaw); this.t0 = performance.now(); this.ms = this.calm ? 1 : ms; this.hop = clamp(Math.hypot(this.to.x - this.cam.x, this.to.y - this.cam.y) * .35, 0, 5000); }
  tick(now) {
    if (!this.on) return; requestAnimationFrame(this.tick); const raw = now - (this.last || now), dt = Math.min(.05, raw / 1000); this.last = now; this.time += dt; if (document.hidden) return;
    if (raw > 30 && raw < 400) this.slow++; else this.slow = Math.max(0, this.slow - .25); if (this.slow > 45 && this.scale > .6) { this.scale *= .82; this.slow = 0; }
    const C = this.cam, c = this.car; if (this.mode === 'drive') this.drive(dt); else c.brake = 0; if (this.traffic) { const up = this.mode === 'drive' ? 0 : clamp(this.eye ? this.eye[2] / 1200 : 1, 0, 1); this.traffic.step(dt, this.mode === 'drive' ? c.x : C.x, this.mode === 'drive' ? c.y : C.y, mix(330, 760, up), this.onbump); }
    if (this.to) { const t = clamp((now - this.t0) / this.ms, 0, 1), e = ease(t); for (const k in this.to) C[k] = mix(this.from[k], this.to[k], e); C.dist += this.hop * Math.sin(Math.PI * e) * .8; if (this.to.car) { } if (t >= 1) { this.to = null; Object.assign(this.goal, C); } }
    else if (this.mode === 'drive') { const s = 1 - Math.exp(-dt * 4); C.x += (c.x + Math.cos(c.a) * 4 - C.x) * (1 - Math.exp(-dt * 14)); C.y += (c.y + Math.sin(c.a) * 4 - C.y) * (1 - Math.exp(-dt * 14)); const tall = this.w < this.h; C.z += ((tall ? -2.2 : .1) - C.z) * s; C.yaw += turn(C.yaw, c.a - Math.PI / 2 + (this.lookx || 0)) * s; C.dist += (mix(tall ? 18 : 12, tall ? 23 : 16.5, clamp(c.v / 34, 0, 1)) - C.dist) * s; C.pitch += ((tall ? .31 : .22) - C.pitch) * s; }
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
    const M = this.mats(), c = this.car, V = this.V_(), ez = this.eye[2], over = clamp((ez - 160) / 700, 0, 1), fogd = mix(3000, 30000, clamp(ez / 2600, 0, 1)), P = this.P, drive = this.mode === 'drive' || this.mode === 'stand' && this.cutR > .4; gl.clearColor(.8, .89, .95, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    const cutOn = this.mode === 'drive' && !this.to ? 1 : 0, use = (p, cut = cutOn) => { gl.useProgram(p.p); const u = p.u; if (u.M) gl.uniformMatrix4fv(u.M, false, M); if (u.eye) gl.uniform3fv(u.eye, this.eye); if (u.fogd) gl.uniform1f(u.fogd, fogd); if (u.car) gl.uniform4f(u.car, c.x, c.y, this.cutR, cut); if (u.t) gl.uniform1f(u.t, this.calm ? 0 : this.time); if (u.fl) gl.uniform1f(u.fl, 0); if (u.X) gl.uniform3f(u.X, V[0], V[4], V[8]); if (u.Y) gl.uniform3f(u.Y, V[1], V[5], V[9]); if (u.Z) gl.uniform3f(u.Z, V[2], V[6], V[10]); return u; };
    const at = (p, b, st, L) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i); for (const [n, s, o] of L) if (p.a[n] >= 0) { gl.enableVertexAttribArray(p.a[n]); gl.vertexAttribPointer(p.a[n], s, gl.FLOAT, false, st * 4, o * 4); } }, A7 = [['a', 3, 0], ['b', 4, 3]], AM = [['a', 3, 0], ['n', 3, 3], ['c', 4, 6]], AC = [['a', 3, 0], ['n', 3, 3], ['m', 3, 6]];
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    let u = use(P.s); const t = Math.tan(this.fov / 2), a = W / H; gl.uniform3f(u.X, V[0] * t * a, V[4] * t * a, V[8] * t * a); gl.uniform3f(u.Y, V[1] * t, V[5] * t, V[9] * t); gl.uniform3f(u.Z, -V[2], -V[6], -V[10]); at(P.s, this.qb, 2, [['a', 2, 0]]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    use(P.g); at(P.g, this.gb.b, 3, [['a', 3, 0]]); gl.drawArrays(gl.TRIANGLES, 0, this.gb.n);
    u = use(P.r); gl.uniform1f(u.wide, ez * .0011 * over); gl.uniform1f(u.over, over); at(P.r, this.rb.b, 7, A7); gl.uniform1f(u.walk, 1); gl.uniform1f(u.ex, 2.6 + over * ez * .0011); gl.drawArrays(gl.TRIANGLES, 0, this.rb.n); gl.uniform1f(u.walk, 0); gl.uniform1f(u.ex, 0); gl.drawArrays(gl.TRIANGLES, 0, this.rb.n);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (this.kb.n && ez < 700) { use(P.k); at(P.k, this.kb.b, 2, [['a', 2, 0]]); gl.drawArrays(gl.TRIANGLES, 0, this.kb.n); }
    const cx = this.cam.x, cy = this.cam.y, fx = -V[2], fy = -V[6], see = far => this.blocks.filter(b => { if (b.tall) return true; const dx = b.x - this.eye[0], dy = b.y - this.eye[1]; return Math.hypot(b.x - cx, b.y - cy) < far && !(this.cam.pitch < .6 && dx * fx + dy * fy < -700); }), all = see(this.tv ? mix(1300, 4200, over) : mix(2300, 9500, over)), walls = (p, L) => { for (const b of L) { at(p, b.vb, 7, A7); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ib); gl.drawElements(gl.TRIANGLES, b.n, b.t, 0); } };
    const big = 1 + (this.mode === 'drive' ? 0 : clamp((ez - 90) / 80, 0, 9)), much = 1 + (this.mode === 'drive' ? 0 : clamp((ez - 90) / 260, 0, 3)), cars = this.traffic.cars.filter(o => o && o.x < 1e8 && (o.x - this.eye[0]) * fx + (o.y - this.eye[1]) * fy > -20), low = ez < 5200;
    const fleet = (p, sh) => { const u = use(p, 0); if (u.fl) gl.uniform1f(u.fl, sh); at(p, this.sb.b, 10, AM); for (const o of cars) { gl.uniform4f(u.at, o.x, o.y, Math.cos(o.h) * much, Math.sin(o.h) * much); if (u.tint) gl.uniform3fv(u.tint, o.col); gl.drawArrays(gl.TRIANGLES, 0, this.sb.n); } };
    const mine = (p, sh) => { const u = use(p, 0); if (u.fl) gl.uniform1f(u.fl, sh); gl.uniform4f(u.at, c.x, c.y, Math.cos(c.a) * big, Math.sin(c.a) * big); gl.uniform1f(u.spin, c.spin % 6.28318); gl.uniform1f(u.steer, c.steer); if (u.brake) gl.uniform1f(u.brake, c.brake || 0); if (u.roll) gl.uniform1f(u.roll, (c.roll || 0) % 1000); at(p, this.cb.b, 9, AC); gl.drawArrays(gl.TRIANGLES, 0, this.cb.n); };
    const still = (p, sh) => { const u = use(p); if (u.fl) gl.uniform1f(u.fl, sh); gl.uniform4f(u.at, 0, 0, 1, 0); for (const b of [this.mb, this.bb]) if (b) { at(p, b.b, 10, AM); gl.drawArrays(gl.TRIANGLES, 0, b.n); } };
    // shade: everything pressed flat along the sun, each spot darkened once
    gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); u = use(P.bs); gl.uniform1f(u.fl, 1); walls(P.bs, this.tv ? all.filter(b => b.tall) : all.filter(b => b.tall || Math.hypot(b.x - cx, b.y - cy) < mix(1100, 3200, over)));
    still(P.ms, 1); if (ez < 1500) { use(P.ts); at(P.ts, this.tb.b, 6, [['a', 3, 0], ['b', 3, 3]]); gl.drawArrays(gl.TRIANGLES, 0, this.tb.n); } if (low) { fleet(P.ms, 1); mine(P.cs, 1); } gl.disable(gl.STENCIL_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (this.trip && !this.trip.hall && this.lb) { u = use(P.l); gl.uniform1f(u.w, .95 + ez * .006); at(P.l, this.lb.b, 4, [['a', 4, 0]]); gl.drawArrays(gl.TRIANGLES, 0, this.lb.n); } gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST); u = use(P.b); const pk = this.pick; gl.uniform4f(u.pick, pk?.x || 0, pk?.y || 0, 0, pk && !pk.path && this.mode === 'map' ? 30 : 0); walls(P.b, all); still(P.m, 0); if (low) { fleet(P.m, 0); mine(P.c, 0); }
    if (!this.tv) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); use(P.t); at(P.t, this.tb.b, 6, [['a', 3, 0], ['b', 3, 3]]); gl.drawArrays(gl.TRIANGLES, 0, this.tb.n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (this.xa) { u = use(P.x); const AX = [['a', 3, 0], ['b', 2, 3]]; gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.T, 0); for (const x of ez < 900 ? [this.xb, this.xa] : [this.xb]) { gl.bindTexture(gl.TEXTURE_2D, x.t); at(P.x, x.b, 5, AX); gl.drawArrays(gl.TRIANGLES, 0, x.n); } if (ez < 260) { at(P.x, this.xp, 5, AX); this.shown.forEach((v, i) => { if (Math.hypot(v.board.x - cx, v.board.y - cy) > 190) return; const p = this.picture(v); if (!p) return; gl.useProgram(P.x.p); gl.bindTexture(gl.TEXTURE_2D, p); gl.drawArrays(gl.TRIANGLES, i * 12, 12); }); } }
    if (this.pb?.n && this.mode === 'map') { use(P.p); gl.enable(gl.BLEND); at(P.p, this.pb.b, 7, A7); gl.drawArrays(gl.TRIANGLES, 0, this.pb.n); gl.disable(gl.BLEND); }
  }
  V_() { return this.V; }
}
function tri(P) { // ear clipping, good enough for roofs and lakes
  const n = P.length, I = P.map((_, i) => i), o = [], X = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); let A = 0; for (let i = 0; i < n; i++) A += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1]; if (A < 0) I.reverse(); let g = n * n;
  while (I.length > 3 && g-- > 0) { let cut = false; for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (X(a, b, c) <= 0) continue; let ok = true; for (const p of I) if (p !== a && p !== b && p !== c && X(a, b, p) >= 0 && X(b, c, p) >= 0 && X(c, a, p) >= 0) { ok = false; break; } if (ok) { o.push(a, b, c); I.splice(i, 1); cut = true; break; } } if (!cut) { o.push(I[0], I[1], I[2]); I.splice(1, 1); } }
  if (I.length === 3) o.push(...I); return o;
}

/* ---------- the guide on top ---------- */
export const MOODS = [['now', 'Right now'], ['marks', 'Landmarks', v => !!v.path], ['dinner', 'Dinner', v => /Restaurant|Steak/.test(v.cat)], ['date', 'Date night', v => v.filters.includes('date-night')], ['drinks', 'Drinks', v => /Cocktail|Rooftop|Speakeasy|Wine/.test(v.cat)], ['business', 'Business', v => v.filters.some(f => /business|client/.test(f))], ['coffee', 'Coffee', v => /Coffee/.test(v.cat) || v.filters.includes('solo-coffee')], ['brunch', 'Brunch', v => v.filters.includes('weekend-brunch')], ['cigars', 'Cigars', v => /Cigar/.test(v.cat) || v.filters.includes('cigars')], ['music', 'Live music', v => /Music/.test(v.cat) || v.filters.includes('live-music')], ['late', 'Late night', v => v.filters.includes('late-night')], ['play', 'Golf and tennis', v => /Golf|Tennis|Recreation/.test(v.cat)], ['all', 'Everything', () => true]];
const nowMood = () => { const d = new Date(), h = d.getHours(), wk = d.getDay() % 6 === 0; return h >= 5 && h < 11 ? 'coffee' : h < 15 && h >= 11 ? (wk ? 'brunch' : 'business') : h < 18 && h >= 15 ? 'drinks' : h >= 18 && h < 22 ? 'dinner' : 'late'; };
const nowLine = { coffee: 'It is morning, so coffee first.', brunch: 'It is the weekend, so brunch.', business: 'It is the middle of the day, so somewhere to do business.', drinks: 'It is late afternoon, so an early drink.', dinner: 'It is dinner time.', late: 'It is late, so these are the late rooms.' };

export function guide({ el, db, tv, calm, store, snd, stage, hint, onlist, onclose, keep, isKept }) {
  const phone = () => !tv && innerWidth < 760; let C, V = [], tags = [], list = [], cur = null, mood = 'now', hood = null, ready, been = new Set(store.get('been', []));
  el.innerHTML = `<canvas></canvas><div class="cshade"></div><div class="labels" aria-hidden="true"></div><p class="cload">Opening up Charlotte</p>
  <header class="ctop"><div class="chead"><h2 tabindex="-1">Charlotte</h2><p class="cline" aria-live="polite"></p></div><div class="ctools"><button data-c="car">Take the car out</button><button data-c="list">Read it as a list</button><button data-c="out" class="cx">Back inside</button></div></header>
  <div class="cmood" role="group" aria-label="What are you after?">${MOODS.map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('')}</div>
  <div class="cards2" role="group" aria-label="Places"></div>
  <article class="cinfo" hidden></article>
  <div class="cnav" hidden><p class="cturn" aria-live="polite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V4M5.500 10.500 12 4l6.500 6.500"/></svg><span><b></b><small></small></span></p><div class="cgo" role="group" aria-label="Drive to"></div></div><button class="cmini" data-c="map" aria-label="Open the full map" hidden><canvas></canvas></button>
  <div class="cdrive" hidden><div class="dash"><b class="spd">0</b><span>mph</span></div><div class="road"><b></b><span></span></div><div class="dbtn"><button data-c="pass" hidden></button><button data-c="auto" hidden></button><button data-c="skip">Skip ahead</button><button data-c="map">Back to the map</button></div></div>
  <div class="pad2" hidden><div class="wheel"><i></i></div><div class="ped"><button data-p="down">Brake</button><button data-p="up">Gas</button></div></div>
  <small class="osm">Map data from OpenStreetMap contributors</small>`;
  const Q = s => $(s, el), cards = Q('.cards2'), info = Q('.cinfo'), labels = Q('.labels'), drv = Q('.cdrive'), pad = Q('.pad2'), nav = Q('.cnav'), mini = Q('.cmini'), go = Q('.cgo');
  const marks = () => V.filter(v => v.path), dash = on => { drv.hidden = !on; nav.hidden = !on; mini.hidden = !on; pad.hidden = !on || !matchMedia('(hover:none)').matches && !phone(); };
  const tag = l => { labels.innerHTML = l.map(v => `<span data-l="${v.id}" class="${v.path ? 'mk' : ''}">${esc(v.name)}<i></i></span>`).join(''); const L = $$('span', labels); V.forEach(v => { v.el = null; }); l.forEach((v, i) => { v.el = L[i]; v.shown = null; v.far = ''; }); tags = l; };
  const say = t => { Q('.cline').textContent = t; };
  function filter() {
    const k = mood === 'now' ? nowMood() : mood, f = MOODS.find(m => m[0] === k)[2]; list = V.filter(v => f(v) && (!v.soon || k === 'all') && (!hood || v.hood === hood || v.path && k === 'marks')); if (!list.length) { hood = null; list = V.filter(f); }
    const o = C.mode === 'drive' || !C.cam ? C.car : C.goal; list.sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y));
    cards.innerHTML = list.map(v => `<button data-v="${v.id}" class="${been.has(v.name) ? 'been' : ''}">${v.img ? `<img src="img/city/${esc(v.img)}.webp" alt="" loading="lazy">` : `<span class="noimg2">${esc(v.name[0])}</span>`}<b>${esc(v.name)}</b><small>${esc(v.cat)}${v.price ? ', ' + esc(v.price) : ''}</small></button>`).join(''); cards.scrollLeft = 0;
    $$('.cmood button', el).forEach(b => { const on = b.dataset.m === mood; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); C.pins([...new Set([...list, ...marks()])].map(v => ({ ...v, done: been.has(v.name) })));
    tag([...new Set([...list, ...marks()])]);
    say(`${mood === 'now' ? nowLine[k] + ' ' : ''}${list.length} ${list.length === 1 ? 'place' : 'places'}${hood ? ' around ' + db.find(c => c.id === hood).name.split(' / ')[0] : ''}.${been.size ? ` You have been to ${been.size}.` : ''}`);
  }
  function bounds(l) { const xs = l.map(v => v.x).sort((a, b) => a - b), ys = l.map(v => v.y).sort((a, b) => a - b), m = a => a[a.length >> 1]; return { x: m(xs), y: m(ys) }; }
  function mapView(ms) { C.mode = 'map'; C.stop(); C.pick = null; cur = null; info.hidden = true; dash(false); cards.hidden = false; el.dataset.mode = 'map'; const b = hood ? bounds(list) : { x: C.car.x, y: C.car.y }; C.fly({ x: b.x, y: b.y, z: 0, dist: hood && hood !== 'uptown' ? 1700 : phone() ? 2300 : 1750, pitch: phone() ? .62 : .5, yaw: C.cam.yaw }, ms); filter(); }
  function only(v) { C.pins([v]); tag([v]); list = [v]; }
  // a good place to stand and look at it, clear of the panel
  function sight(v, dist, yaw) { const X = v.cx ?? v.x, Y = v.cy ?? v.y, g = { z: (v.high || 20) * (phone() ? .1 : .42), ...C.clear({ x: X, y: Y }, dist, yaw), x: X, y: Y }; if (v.path) g.pitch = Math.min(g.pitch, .66); if (phone()) { g.x += Math.sin(g.yaw) * dist * .5; g.y -= Math.cos(g.yaw) * dist * .5; g.z = 0; } else { g.x += Math.cos(g.yaw) * dist * .16; g.y += Math.sin(g.yaw) * dist * .16; } return g; }
  function choose(v, { stay } = {}) {
    cur = v; C.pick = v; $$('button', cards).forEach(b => b.classList.toggle('on', +b.dataset.v === v.id)); snd.note(420, .03);
    if (stay) return C.fly({ x: v.x, y: v.y, z: 0, dist: 900, pitch: .6, yaw: C.cam.yaw + .25 }, 1100);
    C.mode = 'stand'; el.dataset.mode = 'stand'; cards.hidden = true; const g = sight(v, v.look ? v.look * (phone() ? 1.25 : 1) : phone() ? 270 : 240, C.cam.yaw); C.base = g.yaw; C.t1 = C.time; C.goal = { ...C.cam, ...g }; C.fly(g, 2400); only(v); card(v);
  }
  function card(v, arrived) {
    const q = encodeURIComponent((v.mapq || v.name + ' Charlotte')), [la, lo] = [C.org[0] + v.y / C.org[3], C.org[1] + v.x / C.org[2]].map(n => n.toFixed(6));
    info.innerHTML = `${v.img ? `<img src="img/city/${esc(v.img)}.webp" alt="${esc(v.name)}">` : ''}<div class="cbody"><p class="cno">${arrived ? 'You are here. ' : ''}${esc(v.cat)}${v.price ? ', ' + esc(v.price) : ''}</p><h3 tabindex="-1">${esc(v.full || v.name)}</h3><p class="cdesc">${clean(v.desc)}</p>${v.best.length ? `<p class="cbest"><b>Good for</b> ${v.best.map(clean).join(', ')}</p>` : ''}${v.access ? `<p class="cbest"><b>Getting in</b> ${clean(v.access)}</p>` : v.addr ? `<p class="cbest"><b>Where</b> ${clean(v.addr)}</p>` : ''}
    <div class="cacts">${arrived ? (v.thru ? `<button data-c="thru">${esc(v.thru)}</button>` : '') + '<button data-c="on">Keep driving</button>' : '<button data-c="drive">Drive there</button>'}<button data-c="keep">${isKept('city:v' + v.id) ? 'Kept' : 'Keep'}</button><a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la},${lo}" target="_blank" rel="noopener">Street View</a><a href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener">Directions</a>${v.site ? `<a href="https://${esc(v.site.replace(/^https?:\/\//, ''))}" target="_blank" rel="noopener">Their site</a>` : ''}<button data-c="shut">Close</button></div></div>`;
    info.hidden = false; info.classList.remove('in'); void info.offsetWidth; info.classList.add('in'); $('.cacts button', info).focus({ preventScroll: true });
  }
  function wheel() { C.mode = 'drive'; C.pick = null; info.hidden = true; cards.hidden = true; el.dataset.mode = 'drive'; dash(true); tag(V); const c = C.car; go.innerHTML = marks().map(v => `<button data-d="${v.id}">${esc(v.short || v.name)}<small></small></button>`).join('') + '<button data-c="map">More places</button>'; C.fly({ x: c.x + Math.cos(c.a) * 4, y: c.y + Math.sin(c.a) * 4, z: phone() ? -2.2 : 1.1, dist: phone() ? 18 : 10.5, pitch: phone() ? .31 : .22, yaw: c.a - Math.PI / 2 }, 2000); snd.whoosh(); }
  function driveTo(v) { const was = C.mode === 'drive'; cur = v; if (!was) wheel(); C.keys = {}; const d = v.door || [v.x, v.y];
    setTimeout(() => { if (C.mode !== 'drive' || cur !== v) return; const r = C.go(d[0], d[1], () => arrive(v)); if (r) say(`${(r.total / 1609).toFixed(1)} miles to ${v.name}.`); }, calm || was ? 0 : 1300); if (tv) document.activeElement?.blur(); }
  function arrive(v) { if (!been.has(v.name)) { been.add(v.name); store.set('been', [...been]); } snd.clunk(); C.car.v = 0; C.mode = 'stand'; el.dataset.mode = 'stand'; dash(false); C.pick = v; C.base = null; const c = C.car, b = v.board; const g = v.path || b ? front(v) : sight(v, 90, c.a - Math.PI / 2 + .5); C.goal = { ...C.cam, ...g }; C.fly(g, 1900); card(v, true); filter(); only(v); cards.hidden = true; }
  // from the street, looking up at the way in
  function front(v) { // tries a handful of places to stand on the street and keeps the one with the clearest view
    const c = C.car, b = v.board, small = phone(), wide = small ? 0 : v.path ? .15 : .22, p = v.path ? v.path[0] : [b.x, b.y], T = v.path ? v.path[1] : [b.x, b.y], n = C.nearest(p[0], p[1]), far = v.path ? v.front || 36 : (small ? 27 : 19) * (b.z * .7 + .3), hit = (x, y) => C.cov.has(C.cell(x, y)), ux = Math.cos(n.a), uy = Math.sin(n.a); let best = null, bs = 1e9;
    for (const s of [-1, 1]) for (const f of [1, .85, .7, .55]) for (const o of [0, -8, 8, -15, 15]) { const x = n.x + ux * s * f * far - uy * o, y = n.y + uy * s * f * far + ux * o, dx = x - T[0], dy = y - T[1], dist = Math.hypot(dx, dy), yaw = Math.atan2(dx, -dy), sx = Math.cos(yaw) * dist * wide, sy = Math.sin(yaw) * dist * wide, ex = x + sx, ey = y + sy; let k = (1 - f) * 7 + Math.abs(o) / 9; for (let i = 0; i < 20; i++) { const u = i / 22; if (hit(mix(ex, T[0], u), mix(ey, T[1], u))) k += i < 8 ? 3 : 1; if (hit(mix(ex, T[0] + sx, u), mix(ey, T[1] + sy, u))) k += .5; } for (const [a, d] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) if (hit(ex + a, ey + d)) k += 3; const cx = c.x - ex, cy = c.y - ey; if ((-dx * cx - dy * cy) / dist > 7) k -= 4; if (k < bs) { bs = k; best = { k, x: T[0] + sx, y: T[1] + sy, dist, yaw }; } }
    const d = best.dist; best.pitch = small ? .26 : v.path ? .06 : .1; best.z = small ? (v.path ? -d * .12 : -1.5) : v.path ? (v.high || 40) * .12 : 3.9; return best;
  }
  function thru() { const v = cur; if (!v?.path) return; const c = C.car, p = v.path[0], q = v.path[1]; c.x = p[0]; c.y = p[1]; c.a = Math.atan2(q[1] - p[1], q[0] - p[0]); c.v = 3; wheel(); C.through(v.path.slice(1), () => { cur = null; hint(tv ? 'Up is gas. Back returns to the map.' : 'You are through. The car is yours.', 4000); }); }
  const act = { keep: () => { keep(cur); const b = $('[data-c=keep]', info); if (b) b.textContent = isKept('city:v' + cur.id) ? 'Kept' : 'Keep'; }, pass: () => { if (passing) { keep(passing); passing = null; } }, car: () => { cur = null; C.stop(); wheel(); hint(tv ? 'Up is gas, down is brake, left and right steer. Back returns to the map.' : phone() ? 'Hold the gas and the car keeps to the street. Slide the wheel to turn.' : 'Hold the up arrow and the car keeps to the street. Left and right to turn.', 6000); if (tv) document.activeElement?.blur(); }, drive: () => driveTo(cur), on: () => act.car(), thru, auto: () => { const t = C.trip; if (!t) return; if (t.auto) C.take(); else C.resume(); }, skip: () => C.skip(), map: () => { mapView(1900); back1(); }, shut: () => { const v = cur; mapView(1500); setTimeout(() => (v && $(`[data-v="${v.id}"]`, cards) || $('button', cards))?.focus({ preventScroll: true }), 50); }, out: () => close(), list: () => { onlist?.(hood || 'uptown'); } };
  const back1 = () => { if (tv || document.documentElement.classList.contains('keys')) $('button', cards)?.focus({ preventScroll: true }); };
  function close(quiet) { el.classList.remove('on'); document.documentElement.classList.remove('has-city'); C?.halt(); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 450); stage && (stage.paused = false); if (!quiet) onclose?.(); }
  el.addEventListener('click', ev => {
    const b = ev.target.closest('button,a'); if (!b || !C?.org) { if (b?.dataset.c === 'out') close(); return; } const d = b.dataset; ev.stopPropagation(); if (d.c) return act[d.c]?.();
    if (d.m) { mood = d.m; hood = d.m === 'all' || d.m === 'now' ? null : hood; if (C.mode !== 'map') mapView(1400); else { filter(); } snd.note(500, .04); return; } if (d.v !== undefined) return choose(V[+d.v]); if (d.d !== undefined) { snd.note(500, .04); return driveTo(V[+d.d]); }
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
  const up = ev => { if (!pts.delete(ev.pointerId)) return; if (C) { C.held = 0; C.lookx = 0; } if (moved < 7 && C?.org && ev.type === 'pointerup') { let b = null, bd = 46; const roll = C.mode === 'drive'; for (const v of tags) { const p = C.project(v.cx ?? v.x, v.cy ?? v.y, 0), q = v.el && v.shown ? v.at : null; if (!p) continue; const d = Math.min(roll ? 99 : Math.hypot(p.x - ev.clientX, p.y - ev.clientY), q && ev.clientX > q.x - 8 && ev.clientX < q.x + q.w + 8 && Math.abs(ev.clientY - q.y) < 20 ? 0 : 99); if (d < bd) { bd = d; b = v; } } if (b) roll ? driveTo(b) : choose(b); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', ev => ev.preventDefault());
  el.addEventListener('wheel', ev => { if (ev.target.closest('.cinfo,.cards2,.cmood') || !C?.org) return; ev.preventDefault(); if (C.mode === 'drive') return; if (C.to) { C.to = null; C.goal = { ...C.goal, ...C.cam }; } C.goal.dist = clamp(C.goal.dist * Math.exp(ev.deltaY * .0013), 70, 42000); if (C.mode === 'map') C.goal.pitch = clamp(mix(.34, .95, (Math.log(C.goal.dist) - 5) / 5), .3, 1); }, { passive: false });
  const wh = Q('.wheel'); wh.addEventListener('pointerdown', ev => { wh.setPointerCapture(ev.pointerId); turnW(ev); }); wh.addEventListener('pointermove', ev => { if (wh.hasPointerCapture(ev.pointerId)) turnW(ev); }); const turnW = ev => { const r = wh.getBoundingClientRect(), x = clamp((ev.clientX - r.left - r.width / 2) / (r.width * .42), -1, 1); C.take(); C.keys.steer = -x; $('i', wh).style.translate = x * r.width * .34 + 'px 0'; }; for (const n of ['pointerup', 'pointercancel']) wh.addEventListener(n, () => { delete C.keys.steer; $('i', wh).style.translate = ''; });
  $$('[data-p]', pad).forEach(b => { b.addEventListener('pointerdown', ev => { b.setPointerCapture(ev.pointerId); C.take(); C.keys[b.dataset.p] = 1; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { C.keys[b.dataset.p] = 0; }); });
  const K = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }; const tap = {};
  function key(k, held) { // true when the car took it
    if (!C?.org) return false; if (C.mode === 'drive' && K[k]) { const n = K[k]; C.take(); C.keys[n] = 1; clearTimeout(tap[n]); if (!held) tap[n] = setTimeout(() => { C.keys[n] = 0; }, n === 'up' ? 900 : 260); document.activeElement?.blur?.(); return true; }
    if (C.mode === 'map' && 'wasd'.includes(k) && k.length === 1) { C.keys[K[k]] = 1; return true; } return false;
  }
  addEventListener('keyup', ev => { const n = K[ev.key]; if (n && C) { clearTimeout(tap[n]); C.keys[n] = 0; } });
  function back() { if (!C?.org) return close(); if (C.mode === 'drive') return act.map(); if (C.mode === 'stand') return act.shut(); if (hood) { hood = null; return mapView(1200); } close(); }
  let lt = 0, passing = null, lm = 0; const say2 = m => m < 160 ? Math.max(20, Math.round(m * 3.281 / 50) * 50) + ' ft' : (m / 1609).toFixed(1) + ' mi', put = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  function frame(now) {
    if (now - lt < (tv ? 90 : 30)) return; lt = now; const W = innerWidth, H = innerHeight, roll = C.mode === 'drive', used = roll ? [[W - (phone() ? 140 : tv ? 190 : 215), (phone() ? 70 : 100), 400], [W - (phone() ? 140 : tv ? 190 : 215), (phone() ? 100 : 130), 400], [W - (phone() ? 140 : tv ? 190 : 215), (phone() ? 130 : 160), 400], [W - (phone() ? 140 : tv ? 190 : 215), 190, 400], [W, 240, 400]] : [], show = C.mode === 'map' || roll && !C.to, c = C.car; let n = 0; const small = phone(), most = roll ? (small ? 5 : 9) : small ? 10 : 24, floor = roll ? H - (small ? 330 : 190) : small ? H - 250 : tv ? H - 310 : H - 230, top = roll ? (small ? 210 : 150) : small ? 172 : 150;
    if (roll) for (const v of tags) v.d = Math.hypot((v.door?.[0] ?? v.x) - c.x, (v.door?.[1] ?? v.y) - c.y);
    for (const v of [...tags].sort((a, b) => (b === cur) - (a === cur) || !!b.path - !!a.path || (roll ? a.d - b.d : 0))) { let ok = false, x = 0, y = 0; if (show && n < most && (!roll || v === cur || v.d < (v.path ? 2600 : 420))) { const X = v.cx ?? v.x, Y = v.cy ?? v.y, p = C.project(X, Y, 0), t = C.project(X, Y, roll ? (v.path ? v.high * .6 : 8.5) : Math.max(v.high || 0, clamp((p?.w || 0) * .09, 24, 800))); if (p && t && p.w > 6) { const w = v.name.length * (tv ? 12.5 : v.path ? 9.6 : 8.2) + (roll ? 66 : 22); x = roll ? clamp(t.x - w / 2, 8, W - w - 8) : phone() ? clamp(t.x + 8, 8, W - w - 8) : t.x + 8; y = roll ? clamp(t.y, top + 14, floor - 14) : t.y; ok = (roll || small && v.path ? t.x > -60 && t.x < W + 60 : x > 6 && x + w < W - 6) && y > top && y < floor && !used.some(r => x < r[0] + r[2] && x + w > r[0] && Math.abs(y - r[1]) < 32); if (ok) { used.push([x, y, w]); n++; v.at = { x, y, w }; if (roll) { const f = say2(v.d); if (f !== v.far) { v.far = f; v.el.lastChild.textContent = f; } } } } } if (ok) v.el.style.transform = `translate(${x.toFixed(1)}px,${(y - 15).toFixed(1)}px)`; if (v.shown !== ok) { v.shown = ok; v.el.classList.toggle('on', ok); } v.el.classList.toggle('sel', v === cur); }
    if (!roll) return; put(Q('.spd'), String(Math.round(Math.abs(c.v) * 2.237))); if (now - lm > (tv ? 200 : 90)) { lm = now; minimap(mini.firstChild, C, V, cur && C.trip ? { x: cur.door?.[0] ?? cur.x, y: cur.door?.[1] ?? cur.y } : null, clamp(210 + Math.abs(c.v) * 7, 210, 420)); }
    if (now - pin < 300) return; pin = now; const t = C.trip, street = C.street() || 'Side street', turnEl = Q('.cturn'); put(Q('.road b'), C.wild ? 'Off the road' : street); put(Q('.road span'), t && cur && !t.hall ? `${say2(t.total - t.s)} to ${cur.name}` : 'Charlotte, North Carolina');
    let big = 'Pick a place, or just drive', less = tv ? 'Back shows every place on the map' : 'Tap a name to get a route', turnBy = 0; if (t?.hall) { big = cur?.name || 'Straight through'; less = 'Straight through'; } else if (t && cur) { const q = t.turns.find(q => q.s > t.s + 4); if (q) { big = `Turn ${q.d > 0 ? 'left' : 'right'}${q.to ? ' on ' + q.to : ''}`; less = say2(q.s - t.s); turnBy = q.d > 0 ? -90 : 90; } else { big = `Straight ahead to ${cur.name}`; less = say2(t.total - t.s); } }
    put($('b', turnEl), big); put($('small', turnEl), less); $('svg', turnEl).style.rotate = turnBy + 'deg'; $$('[data-d]', go).forEach(b => { const v = V[+b.dataset.d]; put(b.lastChild, say2(v.d ?? 0)); b.classList.toggle('on', v === cur); });
    Q('[data-c=skip]').hidden = !(t && t.auto && !t.hall); const au = Q('[data-c=auto]'); au.hidden = !t || t.hall; if (t) put(au, t.auto ? 'Take the wheel' : 'Drive me there'); let nv = null, nd = 60; if (!t) for (const v of V) if (v.d < nd) { nd = v.d; nv = v; } passing = nv; const pb = Q('[data-c=pass]'); pb.hidden = !nv; if (nv) put(pb, isKept('city:v' + nv.id) ? nv.name + ', kept' : 'Keep ' + nv.name); if (!t) for (const v of V) if (!been.has(v.name) && v.d < 45) { been.add(v.name); store.set('been', [...been]); }
  }
  async function open(where) {
    el.hidden = false; void el.offsetWidth; el.classList.add('on'); document.documentElement.classList.add('has-city'); stage && (stage.paused = true); snd.whoosh(); $('h2', el).focus({ preventScroll: true });
    if (!ready) ready = (async () => { C = api.city = new City(cv, { tv, calm }); await C.load('data/charlotte.json'); let i = 0; V = db.flatMap(c => c.venues.map(v => ({ ...v, hood: c.id, x: C.venues[i][0], y: C.venues[i][1], img: C.venues[i][2], id: i++ }))); V.push(...MARKS.map(m => ({ ...m, mapq: m.q, price: '', best: [], filters: [], access: '', site: '', hood: 'uptown', door: m.path[0], id: i++ }))); const s = V.find(v => v.img === 'uptown-stk-steakhouse'); if (s) Object.assign(s, STK, { cx: -19, cy: -246, door: STK.path[0], short: 'STK' }); C.dress(V); C.onbump = () => snd.clunk(); C.onframe = frame; cv.addEventListener('webglcontextlost', () => location.reload()); el.classList.add('ready'); })().catch(e => { console.error(e); ready = null; close(); onlist?.('uptown'); throw e; });
    try { await ready; } catch { return; } const one = /^[vd]\d+$/.test(where || '') ? V[+where.slice(1)] : null, h = where && db.some(c => c.id === where) ? where : null; hood = h; if (h) mood = 'all'; else if (one) { mood = 'all'; } else if (where !== 'drive') mood = 'now'; C.start(); filter();
    if (where === 'drive') { C.cam = { x: C.car.x, y: C.car.y, z: 1, dist: 500, yaw: C.car.a - 2.4, pitch: .7 }; return act.car(); }
    C.cam = { x: -500, y: -900, z: 0, dist: 5200, yaw: -1.0, pitch: .34 }; if (one) { C.mode = 'map'; Object.assign(C.cam, { x: one.x, y: one.y, dist: 2600, pitch: .7 }); cards.hidden = true; if (where[0] === 'd') { cur = one; driveTo(one); } else choose(one); return; } mapView(3400); if (tv || document.documentElement.classList.contains('keys')) setTimeout(back1, 60);
  }
  const api = { open, close, back, key, get mode() { return C?.mode; } }; return api;
}
