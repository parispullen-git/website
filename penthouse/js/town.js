// What makes the map feel like a town: the landmarks, the signs, the trees and the other cars.
const mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

/* Places worth driving past. `path` is the way through, `gone` is the plain box the map data had there. */
export const MARKS = [
  { key: 'stadium', name: 'Panthers stadium', full: 'Bank of America Stadium', cat: 'Landmark', x: -791, y: -66, cx: -889, cy: -138, look: 430, front: 78, high: 60, addr: '800 S Mint St', q: 'Bank of America Stadium Charlotte', gone: [42], path: [[-748, -46], [-793, -68], [-889, -138], [-800, -240], [-769, -277]], thru: 'Drive onto the field', desc: 'Home of the Carolina Panthers and Charlotte FC, on the west side of Uptown. The gates are open here, so take the car across the 50 yard line.' },
  { key: 'arena', name: 'Hornets arena', full: 'Spectrum Center', cat: 'Landmark', x: 318, y: -140, cx: 357, cy: -227, look: 300, front: 64, high: 60, addr: '333 E Trade St', q: 'Spectrum Center Charlotte', gone: [11034], path: [[321, -118], [330, -146], [357, -227], [386, -300], [400, -328]], thru: 'Drive across the court', desc: 'Home of the Charlotte Hornets, on East Trade Street. Roll straight in and across center court.' },
  { key: 'ritz', name: 'The Ritz-Carlton', full: 'The Ritz-Carlton, Charlotte', cat: 'Hotel', x: 131, y: -86, cx: 148, cy: -106, look: 210, high: 92, addr: '201 E Trade St', q: 'The Ritz-Carlton Charlotte', gone: [9422], path: [[122, -76], [131, -86], [165, -125], [172, -136], [150, -144]], thru: 'Drive through the lobby', desc: 'The hotel at East Trade and College. Bourbon Steak, The Eighth Rule and Sweet July Cafe are all at this address.' }
];
export const STK = { gone: [9450], path: [[-75, -291], [-46, -266], [2, -225], [24, -205]], thru: 'Drive through STK', look: 190, high: 132 };

/* ---------- a small mesh kit: place, normal, color and shine (2 and up glows, color below zero takes the car's paint) ---------- */
class Mesh {
  constructor() { this.v = []; }
  tri(a, b, c, col, k = 0) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], k); }
  quad(a, b, c, d, col, k) { this.tri(a, b, c, col, k); this.tri(a, c, d, col, k); }
  wall(a, b, z0, z1, col, k) { this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], col, k); }
  box(x, y, z0, z1, hx, hy, an, col, k) { const c = Math.cos(an), s = Math.sin(an), P = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); for (let i = 0; i < 4; i++) this.wall(P[i], P[(i + 1) % 4], z0, z1, col, k); this.quad(...P.map(p => [...p, z1]), col, k); if (z0 > .5) this.quad(...P.map(p => [...p, z0]), col, k); }
  tube(x, y, z0, z1, r, col, k, n = 10, r1 = r) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, A = [x + r * Math.cos(a), y + r * Math.sin(a), z0], B = [x + r * Math.cos(b), y + r * Math.sin(b), z0], C = [x + r1 * Math.cos(b), y + r1 * Math.sin(b), z1], D = [x + r1 * Math.cos(a), y + r1 * Math.sin(a), z1]; this.quad(A, B, C, D, col, k); } }
  dome(x, y, z, r, h, col, k, n = 20, m = 6) { for (let j = 0; j < m; j++) { const e = j / m * 1.5708, f = (j + 1) / m * 1.5708; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (t, u) => [x + r * Math.cos(u) * Math.cos(t), y + r * Math.cos(u) * Math.sin(t), z + h * Math.sin(u)]; this.quad(q(a, e), q(b, e), q(b, f), q(a, f), col, k); } } }
}

/* ---------- signs: words drawn once onto a sheet, then hung up ---------- */
const SHEET = 2048;
export class Signs {
  constructor(font) { this.font = font; const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }; this.A = mk(SHEET, SHEET); this.B = mk(SHEET, 1024); this.a = this.A.getContext('2d'); this.b = this.B.getContext('2d'); this.na = 0; this.nb = 0; this.va = []; this.vb = []; this.words = new Map(); }
  fit(g, t, x, y, w, h, wt, fam) { let s = h; do { g.font = `${wt} ${s}px ${fam}`; s -= 2; } while (g.measureText(t).width > w && s > 14); g.fillText(t, x, y); }
  venue(name, cat) { const i = this.na++, w = SHEET / 4, h = 92, x = (i % 4) * w, y = Math.floor(i / 4) * h, g = this.a; g.fillStyle = '#0a1628'; g.fillRect(x, y, w, h); g.fillStyle = '#d8b36a'; g.fillRect(x, y + h - 6, w, 6); g.textBaseline = 'middle'; g.fillStyle = '#f8f2e6'; g.textAlign = 'center'; this.fit(g, name, x + w / 2, y + 36, w - 40, 50, 700, this.font); g.fillStyle = '#d8b36a'; this.fit(g, cat, x + w / 2, y + 71, w - 60, 19, 600, this.font); return [x / SHEET, y / SHEET, (x + w) / SHEET, (y + h) / SHEET]; }
  word(t, { bg = '#0a1628', ink = '#fff', fam = this.font, wt = 800, sp = 0 } = {}) { const key = t + bg + ink; if (this.words.has(key)) return this.words.get(key); const i = this.nb++, w = 1024, h = 128, x = (i % 2) * w, y = Math.floor(i / 2) * h, g = this.b; g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = sp + 'px'; this.fit(g, t, x + w / 2 + sp / 2, y + 68, w - 60, 104, wt, fam); const r = [x / SHEET, y / 1024, (x + w) / SHEET, (y + h) / 1024]; this.words.set(key, r); return r; }
  // a board facing along `an`; both sides read the right way round
  hang(big, uv, x, y, z, w, h, an, both = true) { const V = big ? this.vb : this.va, face = (a, off) => { const n = [Math.cos(a), Math.sin(a)], r = [-n[1], n[0]], P = (s, t) => [x + n[0] * off + r[0] * s * w / 2, y + n[1] * off + r[1] * s * w / 2, z + t * h, s < 0 ? uv[0] : uv[2], t ? uv[1] : uv[3]]; for (const p of [P(-1, 0), P(1, 0), P(1, 1), P(-1, 0), P(1, 1), P(-1, 1)]) V.push(...p); }; face(an, .12); if (both) face(an + Math.PI, .12); }
  floor(uv, x, y, z, w, h, an) { const c = Math.cos(an), s = Math.sin(an), P = (a, b) => [x + a * w / 2 * c - b * h / 2 * s, y + a * w / 2 * s + b * h / 2 * c, z, a < 0 ? uv[0] : uv[2], b < 0 ? uv[3] : uv[1]]; for (const p of [P(-1, -1), P(1, -1), P(1, 1), P(-1, -1), P(1, 1), P(-1, 1)]) this.vb.push(...p); }
}

/* ---------- landmarks ---------- */
const reach = (P, cx, cy, a) => { const dx = Math.cos(a), dy = Math.sin(a); let m = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], ex = q[0] - p[0], ey = q[1] - p[1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-6) continue; const t = ((p[0] - cx) * ey - (p[1] - cy) * ex) / d, u = ((p[0] - cx) * dy - (p[1] - cy) * dx) / d; if (t > 0 && u >= 0 && u <= 1) m = Math.max(m, t); } return m; };
const ringOf = (P, cx, cy, n, sm = 2) => { let R = Array.from({ length: n }, (_, i) => reach(P, cx, cy, i / n * TAU)); for (let k = 0; k < sm; k++) R = R.map((r, i) => (R[(i + n - 1) % n] + r * 2 + R[(i + 1) % n]) / 4); return R; };
const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function stadium(m, S, P) {
  const cx = -889, cy = -138, N = 120, R = ringOf(P, cx, cy, N); let s = 0, c = 0; R.forEach((r, i) => { s += r * Math.sin(2 * i / N * TAU); c += r * Math.cos(2 * i / N * TAU); }); const ax = .5 * Math.atan2(s, c), gates = [.63, -.83, -2.4];
  const at = (i, k, z) => { const a = i / N * TAU, r = R[(i + N) % N] * k; return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; };
  const inner = (i, g, z) => { const a = i / N * TAU, t = a - ax, r = 1 / Math.pow(Math.pow(Math.abs(Math.cos(t)) / (62 + g), 3.4) + Math.pow(Math.abs(Math.sin(t)) / (31 + g), 3.4), 1 / 3.4); return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; };
  const stone = [.80, .79, .77], pale = [.90, .89, .87], blk = [.09, .10, .12], blue = [.0, .50, .80], silver = [.70, .73, .77];
  for (let i = 0; i < N; i++) {
    const j = i + 1, a = i / N * TAU, gate = gates.some(g => near(a, g) < .075), pier = i % 4 === 0;
    const w = (z0, z1, k, col, sh) => m.quad(at(i, k, z0), at(j, k, z0), at(j, k, z1), at(i, k, z1), col, sh);
    if (gate) { w(12, 34, 1.0, blk, .8); } else { w(0, 7, .97, pier ? pale : [.35, .40, .46], pier ? 0 : .7); w(7, 9, .985, pale); w(9, 18, .97, pier ? stone : [.42, .48, .55], pier ? 0 : .6); w(18, 20, .985, blue, .2); w(20, 27, .97, pier ? pale : stone); }
    // the crown of arches
    if (!gate) { const k = (i % 4 + .5) / 4, z = 27 + 5.5 * Math.sin(Math.PI * k), z2 = 27 + 5.5 * Math.sin(Math.PI * (k + .25 > 1 ? 1 : k + .25)); const o = i % 4 === 0 ? 27 : z; m.quad(at(i, .97, i % 4 === 0 ? 27 : Math.max(27, 27 + 5.5 * Math.sin(Math.PI * (i % 4) / 4))), at(j, .97, 27 + 5.5 * Math.sin(Math.PI * (i % 4 + 1) / 4)), at(j, .97, 35), at(i, .97, 35), pale); void z2; void o; }
    m.quad(at(i, .97, 35), at(j, .97, 35), at(j, .93, 35), at(i, .93, 35), pale);
    // stands
    const seat = i % 10 < 1 ? silver : blue, low = i % 10 < 1 ? silver : [.10, .13, .17];
    const pit = gate && near(a, gates[2]) > .1; // the way in
    const mid = (f, z) => { const p = at(i, .93, 0), q = inner(i, 4, 0); return [mix(q[0], p[0], f), mix(q[1], p[1], f), z]; }, mjd = (f, z) => { const p = at(j, .93, 0), q = inner(j, 4, 0); return [mix(q[0], p[0], f), mix(q[1], p[1], f), z]; };
    m.quad(mid(1, 34), mjd(1, 34), mjd(.50, 15.5), mid(.50, 15.5), seat, .1); m.quad(mid(.50, 15.5), mjd(.50, 15.5), mjd(.50, 11.5), mid(.50, 11.5), pale);
    if (!pit) { m.quad(mid(.56, 11.5), mjd(.56, 11.5), mjd(.03, 1.8), mid(.03, 1.8), low, .1); m.quad(mid(.03, 1.8), mjd(.03, 1.8), mjd(.03, 0), mid(.03, 0), blue); }
    m.quad(at(i, .93, .05), at(j, .93, .05), inner(j, 5, .05), inner(i, 5, .05), [.60, .63, .67], .2);
    const f0 = inner(i, 5, .06), f1 = inner(j, 5, .06); m.tri([cx, cy, .06], f0, f1, [.16, .42, .17]);
  }
  const C = Math.cos(ax), Q = Math.sin(ax), F = (u, v, z = .09) => [cx + u * C - v * Q, cy + u * Q + v * C, z], pad = (u0, u1, v0, v1, col, z) => m.quad(F(u0, v0, z), F(u1, v0, z), F(u1, v1, z), F(u0, v1, z), col);
  for (let k = 0; k < 10; k++) pad(-45.7 + k * 9.14, -45.7 + (k + 1) * 9.14, -24.4, 24.4, k % 2 ? [.20, .52, .20] : [.25, .60, .24]);
  pad(-54.9, -45.7, -24.4, 24.4, blue); pad(45.7, 54.9, -24.4, 24.4, blue); for (let k = 0; k <= 20; k++) pad(-45.8 + k * 4.57, -45.5 + k * 4.57, -24.4, 24.4, [.95, .96, .95], .13); for (const v of [-24.6, 24.2]) pad(-55, 55, v, v + .4, [.95, .96, .95], .13);
  S.floor(S.word('CAROLINA', { bg: '#0085ca' }), ...F(-50.3, 0, .16), 42, 7.6, ax + Math.PI / 2); S.floor(S.word('PANTHERS', { bg: '#0085ca' }), ...F(50.3, 0, .16), 42, 7.6, ax - Math.PI / 2);
  for (const d of [-1, 1]) { const p = F(d * 57, 0); m.tube(p[0], p[1], 0, 3, .16, [.98, .82, .15]); const a = F(d * 57, -2.8, 3), b = F(d * 57, 2.8, 3); m.quad(a, b, [b[0], b[1], 3.25], [a[0], a[1], 3.25], [.98, .82, .15]); for (const q of [a, b]) m.tube(q[0], q[1], 3, 12, .12, [.98, .82, .15]); const t = F(d * 88, 0); m.box(t[0], t[1], 27, 41, 1.2, 24, ax, blk, .5); S.hang(1, S.word('PANTHERS', { bg: '#101820', ink: '#7fd0ff' }), t[0] - Math.cos(ax) * d * 1.4, t[1] - Math.sin(ax) * d * 1.4, 31, 40, 5, d > 0 ? ax + Math.PI : ax, false); }
  for (const g of gates) { // three black entrances, each between two domed towers
    const r = reach(P, cx, cy, g), n = [Math.cos(g), Math.sin(g)], o = [-n[1], n[0]]; for (const d of [-1, 1]) { const x = cx + n[0] * (r + 1) + o[0] * d * 15, y = cy + n[1] * (r + 1) + o[1] * d * 15; m.tube(x, y, 0, 37, 5.4, stone, 0, 18); m.tube(x, y, 9, 11, 5.6, blue, .2, 18); m.tube(x, y, 26, 34, 5.6, blk, .8, 18); m.dome(x, y, 37, 5.6, 4.6, blue, .5, 18); }
    const x = cx + n[0] * (r + 3), y = cy + n[1] * (r + 3); m.box(x, y, 12, 26, 1, 10.2, g, blk, .8); S.hang(1, S.word('BANK OF AMERICA STADIUM', { bg: '#101820' }), x + n[0] * 1.1, y + n[1] * 1.1, 20.4, 20, 2.5, g, false); S.hang(1, S.word('HOME OF THE PANTHERS', { bg: '#0085ca' }), x + n[0] * 1.1, y + n[1] * 1.1, 13.4, 20, 2.5, g, false);
  }
  for (let k = 0; k < 4; k++) { const a = ax + Math.PI / 4 + k * Math.PI / 2, r = reach(P, cx, cy, a) * .95, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); m.tube(x, y, 34, 56, .5, silver); m.box(x, y, 55, 60, .6, 7, a, [1, 1, .95], 2); }
}

function arena(m, S, P) {
  const cx = 357, cy = -227, N = 96, R = ringOf(P, cx, cy, N, 14), at = (i, k, z) => { const a = i / N * TAU, r = R[(i + N) % N] * k; return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; };
  const teal = [.0, .52, .58], purple = [.18, .10, .46], silver = [.80, .83, .87], brick = [.70, .50, .38], sand = [.88, .83, .74], ways = [Math.atan2(83, -30), Math.atan2(-82, 33)];
  for (let i = 0; i < N; i++) {
    const j = i + 1, a = i / N * TAU, open = ways.some(g => near(a, g) < .11), pier = i % 6 === 0, w = (z0, z1, k, col, sh) => m.quad(at(i, k, z0), at(j, k, z0), at(j, k, z1), at(i, k, z1), col, sh);
    if (!open) w(0, 7, 1, pier ? sand : brick); w(7, 8, 1.012, sand); w(8, 21, .99, pier ? sand : [.36, .66, .74], pier ? 0 : 1); if (i % 12 === 3) w(9, 20, 1.004, i % 24 === 3 ? teal : purple, .1); w(21, 23, 1.02, i % 2 ? teal : purple, .2); w(23, 28, 1.0, silver, .6);
    for (const [k0, z0, k1, z1] of [[1.02, 28, .86, 33], [.86, 33, .55, 37.5], [.55, 37.5, .2, 39.5], [.2, 39.5, .001, 39.8]]) m.quad(at(i, k0, z0), at(j, k0, z0), at(j, k1, z1), at(i, k1, z1), i % 8 === 0 ? [.62, .68, .74] : [.90, .92, .94], .35);
    if (!open) m.quad(at(i, .94, 20), at(j, .94, 20), at(j, .34, 1.4), at(i, .34, 1.4), i % 8 === 0 ? silver : i % 16 < 8 ? purple : teal, .1); m.tri([cx, cy, .05], at(i, .99, .05), at(j, .99, .05), [.13, .22, .34], .25);
  }
  const ax = Math.atan2(74, -65), C = Math.cos(ax), Q = Math.sin(ax), F = (u, v, z) => [cx + u * C - v * Q, cy + u * Q + v * C, z], pad = (u0, u1, v0, v1, col, z, k) => m.quad(F(u0, v0, z), F(u1, v0, z), F(u1, v1, z), F(u0, v1, z), col, k);
  pad(-17, 17, -10.5, 10.5, teal, .08); pad(-14.3, 14.3, -7.6, 7.6, [.86, .64, .38], .11, .3); for (const d of [-1, 1]) { pad(d * 14.3 - (d > 0 ? 5.8 : 0), d * 14.3 + (d > 0 ? 0 : 5.8), -2.4, 2.4, purple, .13); const h = F(d * 13.1, 0, 0), b = F(d * 14.9, 0, 0); m.tube(b[0], b[1], 0, 3.4, .2, [.2, .2, .24]); m.box(h[0], h[1], 2.9, 4, .06, .9, ax, [.96, .97, 1], .4); } pad(-.08, .08, -7.6, 7.6, [1, 1, 1], .14);
  m.box(cx, cy, 14, 20, 4, 4, ax, [.08, .09, .12], .6); for (let k = 0; k < 4; k++) { const a = ax + k * Math.PI / 2; S.hang(1, S.word('HORNETS', { bg: '#1d1160', ink: '#5fe0e6' }), cx + 4.1 * Math.cos(a), cy + 4.1 * Math.sin(a), 16.2, 7.8, 1.6, a, false); } for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; m.box(cx + 26 * Math.cos(a), cy + 26 * Math.sin(a), 29, 29.6, 3, 1, a, [1, .98, .92], 2); }
  for (const g of [ways[0], ways[1], -2.45, .55, 2.75, -.35]) { const r = R[Math.round((g + TAU) % TAU / TAU * N) % N] + 5, x = cx + r * Math.cos(g), y = cy + r * Math.sin(g); S.hang(1, S.word('SPECTRUM CENTER', { bg: '#1d1160' }), x, y, 15, 46, 5.75, g, false); S.hang(1, S.word('CHARLOTTE HORNETS', { bg: '#00788c' }), x, y, 9, 46, 5.75, g, false); }
}

// a tower lifted off the street so the car can roll through the lobby
function lobby(m, S, P, z, st) {
  let cx = 0, cy = 0; for (const p of P) { cx += p[0] / P.length; cy += p[1] / P.length; } const [a, b] = st.line, L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, nx = -dy, ny = dx, an = Math.atan2(dy, dx), T = st.tri;
  for (let i = 0; i < T.length; i += 3) { const p = [T[i], T[i + 1], T[i + 2]].map(k => P[k]); m.tri(...p.map(q => [...q, .06]), st.floor, .5); m.tri(...p.map(q => [...q, z]), st.ceil, 0); }
  const pt = (s, o) => [a[0] + dx * s + nx * o, a[1] + dy * s + ny * o], inside = (x, y) => { let c = false; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + P.length - 1) % P.length]; if ((p[1] > y) !== (q[1] > y) && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
  for (let s = 3; s < L - 2; s += 7) for (const o of [-st.half, st.half]) { const p = pt(s, o); if (!inside(...p)) continue; m.box(p[0], p[1], 0, z, .55, .55, an, st.post, .3); m.box(p[0], p[1], 0, .7, .75, .75, an, st.trim, .7); m.box(p[0], p[1], z - .8, z, .75, .75, an, st.trim, .7); }
  for (let s = 5; s < L - 3; s += 9) { const p = pt(s, 0); if (st.gold) { m.tube(p[0], p[1], z - 1.1, z, .06, st.trim, .5, 5); m.dome(p[0], p[1], z - 1.7, 1.1, .7, [1, .86, .52], 2, 10, 3); m.tube(p[0], p[1], z - 2.1, z - 1.7, .5, [1, .9, .62], 2, 10, 1.1); } else m.box(p[0], p[1], z - .25, z - .1, .25, st.half * .8, an, [1, .97, 1], 2); }
  for (const o of [-1, 1]) { const e = st.half + 2.6; for (let s = 6; s < L - 5; s += 6) { const p = pt(s, o * e); if (!inside(...p)) continue; if (st.gold) { m.box(p[0], p[1], 0, .95, 1.5, .6, an, [.62, .14, .18], .1); m.box(...pt(s, o * (e + .7)), .3, 1.7, 1.5, .18, an, [.55, .11, .15], .1); } else { m.box(p[0], p[1], 0, .9, 1.9, .7, an, [.97, .97, .98], .5); m.box(...pt(s, o * (e + .8)), 0, 1.9, 2.1, .2, an, [.10, .10, .12], .6); m.tube(...pt(s, o * (e - 1.2)), 0, .8, .5, [.12, .12, .14], .7, 10); } } }
  if (st.rug) { const p = [pt(1, -1.7), pt(L - 1, -1.7), pt(L - 1, 1.7), pt(1, 1.7)]; m.quad(...p.map(q => [...q, .1]), st.rug); }
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 3) continue; const w = Math.atan2(-(q[0] - p[0]), q[1] - p[1]), k = Math.hypot(q[0] - p[0], q[1] - p[1]), s = (cx - p[0]) * Math.cos(w) + (cy - p[1]) * Math.sin(w) > 0 ? -1 : 1, u = [Math.cos(w) * s, Math.sin(w) * s], M = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; m.box(M[0] + u[0] * .4, M[1] + u[1] * .4, z - .3, z + 1.5, .5, k / 2 + .5, w, st.trim, .7); const W = Math.min(k * .86, st.sign), f = Math.atan2(u[1], u[0]); S.hang(1, st.word, M[0] + u[0] * 1.1, M[1] + u[1] * 1.1, z + 1.7, W, W / 8, f, false); if (st.top) S.hang(1, st.word, M[0] + u[0] * .5, M[1] + u[1] * .5, st.top, Math.min(k * .9, 40), Math.min(k * .9, 40) / 8, f, false); }
  for (const [s, d] of [[-1.5, 1], [L + 1.5, -1]]) { const p = pt(s, 0); m.box(p[0], p[1], z - 1.2, z - .7, 3, st.half + 1.5, an, st.trim, .7); void d; }
}

/* ---------- the whole set ---------- */
export function build(found, tri, font) {
  const m = new Mesh(), S = new Signs(font), serif = '"Playfair Display",Georgia,serif', P = id => found.get(id);
  if (P(42)) stadium(m, S, P(42)); if (P(11034)) arena(m, S, P(11034));
  if (P(9422)) lobby(m, S, P(9422), 7, { line: [[131, -86], [165, -125.5]], half: 4.6, floor: [.93, .90, .84], ceil: [.97, .95, .90], post: [.92, .89, .83], trim: [.80, .62, .30], gold: 1, rug: [.10, .17, .33], word: S.word('THE RITZ-CARLTON', { bg: '#f3ede0', ink: '#7a5a1e', fam: serif, wt: 700, sp: 6 }), sign: 26, top: 73, tri: tri(P(9422)) });
  if (P(9450)) lobby(m, S, P(9450), 7, { line: [[-45.5, -265.5], [2.5, -225.5]], half: 6.2, floor: [.20, .20, .23], ceil: [.93, .93, .95], post: [.95, .95, .96], trim: [.07, .07, .09], word: S.word('STK STEAKHOUSE', { bg: '#0b0b0e', sp: 8, wt: 900 }), sign: 26, tri: tri(P(9450)) });
  if (P(9450)) { const w = S.word('STK', { bg: '#0b0b0e', wt: 900, sp: 14 }); S.hang(1, [mix(w[0], w[2], .3), w[1], mix(w[0], w[2], .7), w[3]], -49, -224, 12, 9.6, 3, .72 + Math.PI / 2 - 1.5708); m.tube(-49, -224, 0, 12, .22, [.1, .1, .12], .5); }
  return { mesh: new Float32Array(m.v), signs: S };
}

/* ---------- a board on the pavement for every place in the guide ---------- */
export async function boards(V, S, nearest, hit, C) {
  const m = new Mesh(), at = new Map(), out = [];
  for (const v of V) {
    if (C.tired) await C.rest(); if (v.mark) continue; const n = nearest(v.x, v.y); if (!n) continue; let dx = v.x - n.x, dy = v.y - n.y, l = Math.hypot(dx, dy); const rx = Math.cos(n.a), ry = Math.sin(n.a), side = l > .5 && dx * -ry + dy * rx < 0 ? -1 : 1; dx = -ry * side; dy = rx * side; const key = Math.round(n.x / 9) + ',' + Math.round(n.y / 9), k = at.get(key) || 0; at.set(key, k + 1); const sh = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 11, an = n.a; let x, y, z = 1, bad = 1e9; for (const [o, g] of [[4.2, 1], [3.3, .72], [1.5, .6], [-4.2, 1], [-3.3, .72], [-1.5, .6]]) for (const e of [0, 7, -7, 14, -14, 21, -21, 28, -28, 36, -36]) { const off = (n.s.w / 2 + Math.abs(o)) * Math.sign(o), X = n.x + dx * off + rx * (sh + e), Y = n.y + dy * off + ry * (sh + e); let q = (1 - g) + Math.abs(e) / 40 + (o < 0 ? 1.5 : 0); for (const w of [-3.3 * g, -1.6 * g, 0, 1.6 * g, 3.3 * g]) if (hit(X + dx * w, Y + dy * w)) q += 2; for (const u of out) if (Math.hypot(u.board.x - X, u.board.y - Y) < 9) q += 2; const h = nearest(X, Y); if (h && h.d < h.s.w / 2 + (g < .7 ? 1.2 : 3.2 * g - 1.2)) q += 2; if (q < bad) { bad = q; x = X; y = Y; z = g; } } const uv = S.venue(v.name, v.cat);
    S.hang(0, uv, x, y, 5.9 - (1 - z) * 1.2, 6.4 * z, 1.15 * z, an); for (const d of [-1, 1]) m.box(x + dx * d * 3 * z, y + dy * d * 3 * z, 0, 5.56 + 1.15 * z + .4, .11, .11, an, [.06, .10, .17], .5); m.box(x, y, v.img ? 5.65 - (1 - z) * 1.2 - 3.6 * z : 5.8 - (1 - z) * 1.2, 5.95 - (1 - z) * 1.2 + 1.17 * z, .07, 3.15 * z, an + Math.atan2(0, 1), [.05, .09, .16], .3); v.board = { x, y, an, z }; out.push(v);
  }
  return new Float32Array(m.v);
}

/* ---------- the other cars ---------- */
export function sedan() {
  const m = new Mesh(), B = [-1, 0, 0], G = [.10, .14, .19], K = [.05, .05, .06];
  // side profile, low to high, with the width at each height
  const lower = [[-2.2, .32], [-2.24, .62], [-2.1, .86], [-1.2, .93], [1.0, .90], [1.95, .74], [2.2, .56], [2.18, .3]], w0 = .9;
  for (let i = 0; i + 1 < lower.length; i++) { const [a, b] = [lower[i], lower[i + 1]]; m.quad([a[0], w0, a[1]], [a[0], -w0, a[1]], [b[0], -w0, b[1]], [b[0], w0, b[1]], B, 1); } for (const s of [-1, 1]) for (let i = 1; i + 1 < lower.length; i++) m.tri([lower[0][0], s * w0, lower[0][1]], [lower[i][0], s * w0, lower[i][1]], [lower[i + 1][0], s * w0, lower[i + 1][1]], B, 1);
  const lo = [[-1.75, .88], [-1.0, .92], [.35, .92], [1.05, .89]], hi = [[-1.05, 1.42], [-.7, 1.47], [.05, 1.47], [.3, 1.42]], wt = .66, wb = .82; m.quad([lo[0][0], wb, lo[0][1]], [lo[0][0], -wb, lo[0][1]], [hi[0][0], -wt, hi[0][1]], [hi[0][0], wt, hi[0][1]], G, 1.4); m.quad([lo[3][0], wb, lo[3][1]], [lo[3][0], -wb, lo[3][1]], [hi[3][0], -wt, hi[3][1]], [hi[3][0], wt, hi[3][1]], G, 1.4); m.quad([hi[0][0], wt, 1.42], [hi[0][0], -wt, 1.42], [hi[3][0], -wt, 1.42], [hi[3][0], wt, 1.42], B, 1); for (const s of [-1, 1]) m.quad([lo[0][0], s * wb, lo[0][1]], [lo[3][0], s * wb, lo[3][1]], [hi[3][0], s * wt, 1.42], [hi[0][0], s * wt, 1.42], G, 1.4);
  for (const x of [-1.35, 1.35]) for (const s of [-1, 1]) { const N = 12; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, q = (t, r, y) => [x + r * Math.cos(t), y, .34 + r * Math.sin(t)]; m.quad(q(a, .34, s * .7), q(b, .34, s * .7), q(b, .34, s * .94), q(a, .34, s * .94), K); m.tri([x, s * .95, .34], q(a, .34, s * .94), q(b, .34, s * .94), i % 2 ? [.55, .57, .6] : [.12, .12, .13], .4); } }
  for (const y of [-.62, .62]) { m.box(2.17, y, .52, .68, .06, .2, 0, [1, .98, .9], 2); m.box(-2.22, y, .62, .78, .04, .22, 0, [.95, .08, .06], 2); } return new Float32Array(m.v);
}
const PAINT = [[.93, .94, .95], [.93, .94, .95], [.12, .13, .15], [.62, .65, .69], [.80, .12, .12], [.10, .30, .66], [.96, .76, .12], [.05, .50, .50], [.86, .42, .14], [.30, .36, .32]];
export class Traffic {
  constructor(C, n) { this.C = C; this.n = n; this.cars = []; }
  ok(i) { const c = this.C.M[i + 1] & 7; return c > 0 && c < 6; }
  place(k, fx, fy, r, first) { const C = this.C; for (let t = 0; t < 14; t++) { const a = Math.random() * TAU, d = first ? Math.random() * r : mix(.55, 1, Math.random()) * r, L = C.seg.get(Math.floor((fx + Math.cos(a) * d) / 100) + ',' + Math.floor((fy + Math.sin(a) * d) / 100)); if (!L) continue; const s = L[Math.floor(Math.random() * L.length)]; if (!this.ok(s.i) || s.c === 5 && Math.random() < .6) continue; const X = C.X, L2 = Math.hypot(s.bx - s.ax, s.by - s.ay); if (L2 < 2) continue; const u = { a: s.a, b: s.b, i: s.i, L: L2, t: Math.random() * L2, v: 7, h: Math.atan2(s.by - s.ay, s.bx - s.ax), top: mix(8, 13, Math.random()), col: PAINT[Math.floor(Math.random() * PAINT.length)], ox: 0, oy: 0, bx: 0, by: 0, bvx: 0, bvy: 0 }; if (!s.one && Math.random() < .5) { u.a = s.b; u.b = s.a; u.h += Math.PI; } this.set(u, 1); if (!first && Math.hypot(u.x - C.car.x, u.y - C.car.y) < 60) continue; this.cars[k] = u; return; } }
  set(u, now, dt = 0) { const C = this.C, X = C.X, ax = X[u.a * 2] / 10, ay = X[u.a * 2 + 1] / 10, bx = X[u.b * 2] / 10, by = X[u.b * 2 + 1] / 10, f = u.t / u.L, h = Math.atan2(by - ay, bx - ax), one = C.M[u.i + 1] & 8, w = C.M[u.i + 2] * (one ? .22 : .25), k = now ? 1 : 1 - Math.exp(-dt * 5); const d = Math.atan2(Math.sin(h - u.h), Math.cos(h - u.h)); u.h += d * k; const lx = Math.sin(h) * w, ly = -Math.cos(h) * w; u.ox += (lx - u.ox) * k; u.oy += (ly - u.oy) * k; u.x = mix(ax, bx, f) + u.ox + u.bx; u.y = mix(ay, by, f) + u.oy + u.by; }
  step(dt, fx, fy, r, bump) {
    const C = this.C, p = C.car, live = C.mode === 'drive'; for (let k = 0; k < this.n; k++) {
      const u = this.cars[k]; if (!u) { this.place(k, fx, fy, r, !this.warm); continue; } if (Math.hypot(u.x - fx, u.y - fy) > r * 1.25) { this.place(k, fx, fy, r, false); continue; }
      let want = u.top; const c = Math.cos(u.h), s = Math.sin(u.h), see = (x, y, gap) => { const dx = x - u.x, dy = y - u.y, f = dx * c + dy * s; if (f > 0 && f < gap + 10 && Math.abs(dy * c - dx * s) < 2) want = Math.min(want, Math.max(0, (f - gap) * .9)); }; for (const o of this.cars) if (o && o !== u && Math.abs(o.x - u.x) < 18 && Math.abs(o.y - u.y) < 18 && Math.cos(o.h - u.h) > .2) see(o.x, o.y, 6.5); if (live) see(p.x, p.y, 8);
      u.v += Math.max(-9 * dt, Math.min(3 * dt, want - u.v)); u.t += u.v * dt;
      if (live) { const dx = u.x - p.x, dy = u.y - p.y, l = Math.hypot(dx, dy); if (l < 2.9 && !(u.hit > 0)) { const q = Math.max(3, Math.abs(p.v)) * .55; u.bvx = dx / (l || 1) * q; u.bvy = dy / (l || 1) * q; u.hit = 1.2; bump?.(); } } u.hit = (u.hit || 0) - dt; u.bx += u.bvx * dt; u.by += u.bvy * dt; const e = Math.exp(-dt * 2.4); u.bvx *= e; u.bvy *= e; if (u.hit < 0) { u.bx *= Math.exp(-dt * 1.2); u.by *= Math.exp(-dt * 1.2); }
      let g = 0; while (u.t >= u.L && g++ < 6) { const L = C.adj[u.b], O = []; for (let q = 0; q < L.length; q += 3) if (L[q] !== u.a && this.ok(L[q + 2])) { const w = 7 - (C.M[L[q + 2] + 1] & 7); for (let z = 0; z < w; z++) O.push(q); } let q = O.length ? O[Math.floor(Math.random() * O.length)] : -1; if (q < 0) { u.x = 1e9; break; } u.t -= u.L; u.a = u.b; u.b = L[q]; u.i = L[q + 2]; const X = C.X; u.L = Math.max(.5, Math.hypot(X[u.b * 2] - X[u.a * 2], X[u.b * 2 + 1] - X[u.a * 2 + 1]) / 10); } if (u.x < 1e8) this.set(u, 0, dt);
    } this.warm = 1;
  }
}

/* ---------- trees, along the streets and in the parks ---------- */
export async function trees(C, G, V, few) {
  const v = [], cap = few ? 2600 : 11000; let n = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const put = (x, y, s) => { if (n >= cap || C.cov.has(C.cell(x, y)) || V.some(p => p.an !== undefined && Math.abs(p.x - x) < 11 && Math.abs(p.y - y) < 11)) return; const q = C.nearest(x, y); if (q && q.d < q.s.w / 2 + 1.6) return; n++; const k = rnd(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) v.push(x, y, s, a, b, k); };
  for (const g of G) { if (C.tired) await C.rest(); if (g[0] !== 1) continue; const P = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 1; i < g.length; i += 2) { P.push([g[i], g[i + 1]]); x0 = Math.min(x0, g[i]); x1 = Math.max(x1, g[i]); y0 = Math.min(y0, g[i + 1]); y1 = Math.max(y1, g[i + 1]); } if (Math.hypot((x0 + x1) / 2, (y0 + y1) / 2) > 3000) continue; const want = Math.min(140, (x1 - x0) * (y1 - y0) / 420); for (let k = 0; k < want; k++) { const x = mix(x0, x1, rnd()), y = mix(y0, y1, rnd()); let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; if (c) put(x, y, mix(3, 5.5, rnd())); } }
  const close = (x, y) => Math.hypot(x, y) < 2300 || V.some(p => Math.abs(p.x - x) < 260 && Math.abs(p.y - y) < 260), done = new Set(), S = [];
  for (const L of C.seg.values()) for (const s of L) if (!done.has(s) && s.c > 1 && s.c < 6) { done.add(s); S.push([Math.hypot(s.ax, s.ay), s]); } S.sort((a, b) => a[0] - b[0]);
  for (const [, s] of S) { if (C.tired) await C.rest(); if (n >= cap) break; if (!close(s.ax, s.ay)) continue; const l = Math.hypot(s.bx - s.ax, s.by - s.ay); if (l < 9) continue; const dx = (s.bx - s.ax) / l, dy = (s.by - s.ay) / l, step = s.c === 5 ? 15 : 13; for (let t = 7; t < l - 5; t += step) for (const d of [-1, 1]) { if (rnd() < .34) continue; const o = s.w / 2 + 2.5 + rnd() * (s.c === 5 ? 4 : .6); put(s.ax + dx * t - dy * d * o, s.ay + dy * t + dx * d * o, s.c === 5 ? mix(2.6, 4.8, rnd()) : mix(2.0, 2.9, rnd())); } }
  return new Float32Array(v);
}

/* ---------- painted crossings where streets meet ---------- */
export function crossings(C, few) {
  const v = [], X = C.X, by = new Map(), seen = new Set(); if (few) return new Float32Array(0);
  for (const L of C.seg.values()) for (const s of L) { if (seen.has(s) || s.c < 2 || s.c > 5) continue; seen.add(s); if (Math.hypot(s.ax, s.ay) > 1500) continue; for (const [n, o] of [[s.a, s.b], [s.b, s.a]]) { let l = by.get(n); if (!l) by.set(n, l = []); if (!l.some(e => e.o === o)) l.push({ o, w: s.w }); } }
  for (const [n, L] of by) { if (L.length < 3) continue; const W = Math.max(...L.map(e => e.w)); if (W < 11) continue; const x = X[n * 2] / 10, y = X[n * 2 + 1] / 10; for (const e of L) { const ex = X[e.o * 2] / 10 - x, ey = X[e.o * 2 + 1] / 10 - y, l = Math.hypot(ex, ey); if (l < W / 2 + 6 || e.w < 7) continue; const dx = ex / l, dy = ey / l, k = Math.floor(e.w / 1.5); for (let i = 0; i < k; i++) { const o = (i + .5 - k / 2) * 1.4, a = W / 2 + 1.2, b = a + 2.8, h = .36, P = (t, q) => [x + dx * t - dy * q, y + dy * t + dx * q]; for (const p of [P(a, o - h), P(b, o - h), P(b, o + h), P(a, o - h), P(b, o + h), P(a, o + h)]) v.push(...p); } } }
  return new Float32Array(v);
}

/* ---------- the little map ---------- */
export function minimap(cv, C, V, dest, R) {
  const g = cv.getContext('2d'), D = C.tv ? 1 : Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth; if (!W) return; if (cv.width !== Math.round(W * D)) cv.width = cv.height = Math.round(W * D); const c = C.car, k = W / 2 / R; g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#e4e8dc'; g.fillRect(0, 0, W, W); g.save(); g.translate(W / 2, W * .62); g.rotate(c.a - Math.PI / 2); g.scale(k, -k); g.translate(-c.x, -c.y);
  for (const p of C.land) { if (p.k > 2 || p.x1 < c.x - R * 2 || p.x0 > c.x + R * 2 || p.y1 < c.y - R * 2 || p.y0 > c.y + R * 2) continue; g.fillStyle = p.k === 1 ? '#bcd9a4' : '#93c5ea'; g.beginPath(); p.P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); }
  const B = [[], [], []], n = Math.ceil(R * 1.5 / 100), cx = Math.floor(c.x / 100), cy = Math.floor(c.y / 100), seen = new Set(); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of C.seg.get((cx + i) + ',' + (cy + j)) || []) if (!seen.has(s)) { seen.add(s); B[s.c === 0 ? 0 : s.c < 4 ? 2 : 1].push(s); }
  g.lineCap = 'round'; for (const [w, col, l] of [[9, '#c3c9cf', B[0]], [13, '#b9c2c9', B[1]], [21, '#aab5bf', B[2]], [9, '#fff', B[1]], [16, '#fff', B[2]]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (const s of l) { g.moveTo(s.ax, s.ay); g.lineTo(s.bx, s.by); } g.stroke(); }
  if (C.trip) { g.strokeStyle = '#1b74f0'; g.lineWidth = 15; g.lineJoin = 'round'; g.beginPath(); C.trip.P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); } g.restore();
  const put = v => { const dx = (v.x - c.x) * k, dy = (v.y - c.y) * k, s = Math.sin(c.a), q = Math.cos(c.a); return [W / 2 + dx * s - dy * q, W * .62 - (dx * q + dy * s)]; }; for (const v of V) { const [x, y] = put(v); if (Math.hypot(x - W / 2, y - W / 2) > W / 2 - 4) continue; g.fillStyle = v.mark ? '#c08a2b' : '#0a1628'; g.beginPath(); g.arc(x, y, v.mark ? 5 : 3, 0, TAU); g.fill(); }
  if (dest) { let [x, y] = put(dest); const l = Math.hypot(x - W / 2, y - W / 2), m = W / 2 - 11; if (l > m) { x = W / 2 + (x - W / 2) * m / l; y = W / 2 + (y - W / 2) * m / l; } g.fillStyle = '#e5352b'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.stroke(); }
  g.fillStyle = '#0a1628'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, W * .62 - 11); g.lineTo(W / 2 + 8, W * .62 + 8); g.lineTo(W / 2, W * .62 + 4); g.lineTo(W / 2 - 8, W * .62 + 8); g.closePath(); g.fill(); g.stroke();
}
