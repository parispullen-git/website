import { Stage, ease } from './stage.js?v=1224g';
import { ROOMS, FLOORS, CODE, BEYOND } from './house.js?v=1224g';
import { DB, ready, PAGES, CASES, search, channels, lookView, lookName, tellHouse, today } from './pages.js?v=1224g';
import * as snd from './sound.js?v=1224g';
import { guide } from './city.js?v=1224g';
import { gallery } from './gallery.js?v=1224g';
import { store, keep, isKept, kept, night, desk, tell, ask, venueItem } from './keep.js?v=1224g';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const flags = location.hash + location.search, root = document.documentElement;
const TV = /tv\b|firestick/.test(flags) || /\bAFT|Fire TV|SMART-TV|BRAVIA|GoogleTV/i.test(navigator.userAgent);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || /calm/.test(flags);
// players from other sites only run on a real address, inside a preview frame they become links
window.EMBED = /^(localhost|127\.0\.0\.1|(www\.)?parispullen\.com)$/.test(location.hostname);
const phone = () => !TV && innerWidth < 760;
root.classList.toggle('istv', TV); root.classList.toggle('calm', calm);

const found = new Set(store.get('found', [])), digits = store.get('digits', [null, null, null, null]);
const total = Object.values(ROOMS).reduce((n, r) => n + r.items.length, 0);
const allFound = () => Object.entries(ROOMS).reduce((n, [k, r]) => n + r.items.filter(i => found.has(k + '.' + i.id)).length, 0);

let stage, here = null, busy = false, dark = false, hist = [], retFocus = null, at = null;
const spots = $('#spots'), sheet = $('#sheet'), tv = $('#tv'), map = $('#map'), safe = $('#safe'), game = $('#game'), cityEl = $('#city'), galEl = $('#gallery'), lamp = $('#lamp');
tellHouse(() => ({ found: allFound(), total, digits }));
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
let hintT; const hint = (t, ms = 5200) => { const h = $('#hint'); h.textContent = t; h.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('on'), ms); };

/* ---------- the house ---------- */
function where() {
  const r = ROOMS[here], n = r.items.filter(i => found.has(here + '.' + i.id)).length;
  $('#where b').textContent = r.name; $('#where span').textContent = `${r.floor}. ${n} of ${r.items.length} found here, ${allFound()} of ${total} in the house`;
}
function furnish() {
  const r = ROOMS[here];
  spots.innerHTML = r.doors.map(d => `<button class="spot door ${d.dir}" data-id="${d.id}"><i></i><span>${d.name}</span></button>`).join('')
    + r.items.map(i => `<button class="spot ${i.secret ? 'secret' : ''} ${i.big ? 'big' : ''} ${found.has(here + '.' + i.id) ? 'seen' : ''}" data-id="${i.id}"><i></i><span>${i.name}</span></button>`).join('');
  spots.pos = [...r.doors, ...r.items].map((o, n) => ({ o, el: spots.children[n] }));
  where(); dock();
}
function place() {
  if (!spots.pos || busy) return;
  const W = innerWidth, H = innerHeight, ph = phone(), top = TV ? 130 : ph ? 84 : 98, bot = ph ? 178 : TV ? 120 : 110, side = TV ? 96 : 34;
  for (const { o, el } of spots.pos) {
    const p = stage ? stage.project(o.x, o.y) : flatPos(o.x, o.y); let show = !!p && !(ph && o.to), x = 0, y = 0;
    if (p && !(ph && o.to)) {
      x = p.x; y = p.y;
      if (o.to) { const m = o.dir === 'up' || o.dir === 'down' ? side + 26 : side; x = Math.min(W - m, Math.max(m, x)); y = Math.min(H - (x < 440 && !ph ? bot + 80 : bot), Math.max(top, y)); }
      else if (x < 8 || x > W - 8 || y < (TV ? 34 : top - 26) || y > H - bot + 30) show = false;
      if (o.secret) { const d = stage ? Math.hypot(x - stage.torch.x * W, y - stage.torch.y * H) / Math.min(H, W * 1.3) : 0; show = show && dark && (TV || d < .3); }
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.classList.toggle('flip', x > W - (ph ? 150 : 220));
    }
    if (el.show !== show) { el.show = show; el.classList.toggle('off', !show); el.tabIndex = show ? 0 : -1; }
  }
}
const flatPos = (x, y) => { const f = $('#flat'), A = f.naturalWidth / f.naturalHeight || 1.78, V = innerWidth / innerHeight, w = V > A ? innerWidth : innerHeight * A, h = w / A; return { x: innerWidth / 2 + (x / 100 - .5) * w, y: innerHeight / 2 + (y / 100 - .5) * h }; };

async function enter(id, from, pass) {
  if (busy || !ROOMS[id]) return; const first = !here; if (id === here) return;
  busy = true; spots.classList.add('hide');
  if (!stage) { here = id; const f = $('#flat'); f.src = `img/rooms/${id}.webp`; f.alt = ROOMS[id].name; await f.decode().catch(() => {}); busy = false; furnish(); spots.classList.remove('hide'); return; }
  const next = stage.load(id); next.catch(() => {});
  try {
    if (!first) {
      snd.whoosh();
      if (from) { stage.aim(from.x, from.y); const p = stage.project(from.x, from.y); if (p) { stage.cam.ox = p.x / stage.w; stage.cam.oy = p.y / stage.h; } stage.tween({ ox: .5, oy: .5 }, 760, ease.io); }
      stage.tween({ k: .52, zoom: 1.5, warp: pass ? 1.15 : .8, fade: pass ? 0 : .5 }, 760, ease.in);
      await Promise.all([wait(740), next]);
    }
    const r = await next; here = id; stage.tweens = []; stage.show(r, ROOMS[id]);
    Object.assign(stage.cam, { tv: id === 'living' ? tvOn : 0, k: 0, follow: 0, zoom: first ? 1.5 : 1.38, warp: first ? .5 : .7, fade: first || pass ? 0 : .5, ox: .5, oy: .5 }); stage.drag.x = stage.dragT.x; 
    busy = false; furnish(); $('#load').classList.add('done');
    if (first) stage.cam.fade = 1;
    await stage.tween({ zoom: 1, warp: 0, fade: 1 }, first ? 2200 : 1050, ease.out); stage.cam.follow = undefined;
    spots.classList.remove('hide'); if (TV) focusFirst();
    ROOMS[id].doors.filter(d => ROOMS[d.to]).forEach((d, i) => setTimeout(() => stage.load(d.to).catch(() => {}), 500 + i * 400));
    if (pass) hint('A secret passage. It works both ways.');
    try { history.replaceState(null, '', location.pathname + location.search + '#' + (TV ? 'tv-' : '') + id); } catch {}
  } catch (err) { busy = false; spots.classList.remove('hide'); stage.tween({ k: 0, zoom: 1, warp: 0, fade: 1 }, 300); hint('That door is stuck. Try it again.'); }
}

async function touch(o, el) {
  if (busy) return; const key = here + '.' + o.id;
  if (!found.has(key)) { found.add(key); store.set('found', [...found]); el.classList.add('seen'); where(); snd.note(660); }
  if (o.pass) return enter(o.pass, o, true);
  if (o.digit !== undefined) { digits[o.digit] = CODE[o.digit]; store.set('digits', digits); snd.clunk(); spots.classList.add('hide'); const left = digits.filter(d => d == null).length; await fly(o); hint(`Inside, a card with one number: ${CODE[o.digit]}. It goes in place ${o.digit + 1}. ${left ? left + ' more to find.' : 'That is all four. Go to the vault.'}`, 7000); await wait(2600); spots.classList.remove('hide'); await land(); return TV && focusSpot(); }
  if (o.act === 'tv') return tvStart(o);
  if (o.act === 'vault') { await fly(o); return vaultDoor(); }
  if (o.act === 'game') { await fly(o); return playGame(); }
  fly(o); open(o.go === 'note' ? 'note:' + JSON.stringify(o.note) : o.go);
}
function fly(o, amt = .38, ms = 1150) { if (!stage) return Promise.resolve(); snd.note(330, .04); at = o; stage.aim(o.x, o.y, phone() ? 0 : .22); if (phone()) stage.focus.v -= .12; return stage.tween({ k: amt, zoom: 1.22 }, ms); }
function land() { at = null; return stage ? stage.tween({ k: 0, zoom: 1 }, 1000) : Promise.resolve(); }

/* ---------- lights ---------- */
function lights() {
  dark = !dark; root.classList.toggle('dark', dark); $$('[data-act=lights]').forEach(b => { b.setAttribute('aria-pressed', dark); b.textContent = dark ? 'Lights on' : 'Lights out'; }); snd.clunk();
  stage?.tween({ dark: dark ? 1 : 0 }, 700); if (stage && phone()) stage.torch = { x: .5, y: .42 };
  if (dark) hint(TV ? 'Move around. Some things only show in the dark.' : 'Your torch follows ' + (matchMedia('(hover:none)').matches ? 'your finger' : 'the pointer') + '. Some things only show in the dark.');
}

// the light: one colour, two colours, or something that moves. [name, swatch, gel, colour, second colour, brightness, effect]
const MOODS = [['House light', '#ffd9a0', 0], ['Red', '#e8231c', 1, [1, .09, .07]], ['Amber', '#ff9a2e', .9, [1, .55, .16]], ['Green', '#1fae62', 1, [.1, .78, .42]], ['Teal', '#16b3b8', 1, [.08, .72, .78]], ['Blue', '#2f6bff', 1, [.16, .4, 1]], ['Violet', '#8a4dff', 1, [.52, .26, 1]], ['Pink', '#ff4f9a', 1, [1, .25, .58]], ['Black and white', '#c9ccd4', 1.25, [.92, .95, 1]],
  ['Red and blue', 'linear-gradient(90deg,#e8231c,#2f6bff)', 1, [1, .08, .1], [.1, .3, 1]], ['Pink and teal', 'linear-gradient(90deg,#ff4f9a,#16b3b8)', 1, [1, .22, .55], [.06, .72, .8]], ['Sunset', 'linear-gradient(90deg,#ff9a2e,#8a4dff)', .95, [1, .48, .14], [.45, .2, .95]],
  ['Candlelight', '#c86a1e', .85, [1, .5, .15], 0, .72, t => .9 + .07 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + .05 * Math.sin(t * 13.7)], ['Storm', '#4d6a94', .8, [.35, .5, .85], 0, .5, t => { const q = t % 9, f = q < .5 ? Math.exp(-q * 7) : 0; return 1 + f * 1.1; }], ['After hours', 'linear-gradient(90deg,#ff4f9a,#8a4dff,#2f6bff)', 1, [1, .2, .5], [.2, .3, 1], .95, (t, C) => { const w = (a, p) => .5 + .5 * Math.sin(t * .45 + p + a); C.gr = .25 + .75 * w(0, 0); C.gg = .12 + .3 * w(0, 2.1); C.gb = .25 + .75 * w(0, 4.2); C.hr = .25 + .75 * w(2.4, 0); C.hg = .12 + .3 * w(2.4, 2.1); C.hb = .25 + .75 * w(2.4, 4.2); return 1; }]];
let mood = 0;
function setMood(i) {
  mood = i; const [n, , g, a, b, lift = 1, fx] = MOODS[i]; snd.clunk(); $('#bmood span').textContent = i ? n : 'Change the light'; $$('[data-mood]', lamp).forEach((x, j) => x.setAttribute('aria-pressed', j === i));
  if (!stage) { root.style.setProperty('--gel', i ? `sepia(1) saturate(3) hue-rotate(${a ? Math.round(Math.atan2(1.732 * (a[1] - a[2]), 2 * a[0] - a[1] - a[2]) * 57.3 - 40) : 0}deg) brightness(${lift})` : 'none'); return; }
  stage.fx = fx && !calm ? fx : null; const h = b || a || [1, 1, 1], c = a || [stage.cam.gr, stage.cam.gg, stage.cam.gb]; stage.tween({ gel: g, gr: c[0], gg: c[1], gb: c[2], hr: h[0], hg: h[1], hb: h[2], split: b ? 1 : 0, lift }, 900);
}
function light() {
  if (lamp.classList.contains('on')) { hide(lamp); $('#bmood').setAttribute('aria-expanded', false); $('#bmood').focus({ preventScroll: true }); return; }
  if (!lamp.children.length) lamp.innerHTML = `<div class="sw2"><button data-act="lights" aria-pressed="${dark}">${dark ? 'Lights on' : 'Lights out'}</button><button data-act="sound" aria-pressed="${$('#bsound').getAttribute('aria-pressed')}">${$('#bsound').textContent}</button></div><div class="sw">` + MOODS.map((m, i) => `<button data-mood="${i}" aria-pressed="${i === mood}"><i style="background:${m[1]}"></i>${m[0]}</button>`).join('') + '</div><button data-act="light" class="shut">Done</button>';
  show(lamp); $('#bmood').setAttribute('aria-expanded', true); $$('[data-mood]', lamp)[mood].focus({ preventScroll: true });
}

/* ---------- the briefcase ---------- */
const KIND = { film: 'Watch', play: 'Watch', book: 'Read', read: 'Read', law: 'Laws', drink: 'Pour', food: 'Cook', album: 'Listen', look: 'Wear', style: 'Wear', urw: 'Files', case: 'Files' }; let holding = null;
function keepable(ref, k, a, p) {
  if (!KIND[k] || (k === 'food' && !a)) { holding = null; } else { const lk = k === 'style' || k === 'look', im = $('.page img', sheet), r = lk ? 'look:' + (a || 'navy,white,blue') : k === 'law' ? 'law:' + (a || today()) : k === 'drink' ? 'drink:' + (a || 0) : ref; holding = { ref: r, t: lk ? lookName(a || 'navy,white,blue') : k === 'law' ? $('.law .plate p', sheet).textContent : p.t, s: k === 'law' ? p.t : p.s || '', img: im && !/mark\.svg/.test(im.src) ? im.getAttribute('src') : '', k: KIND[k] }; }
  keepLabel();
}
function keepLabel() { const b = $('.kp', sheet); b.hidden = !holding; if (holding) { const y = isKept(holding.ref); b.textContent = y ? 'Kept' : 'Keep'; b.setAttribute('aria-pressed', y); } }
function count() { const n = kept().length + (night() ? 1 : 0), c = $('#count'); c.textContent = n; c.hidden = !n; } count();
addEventListener('kept', ev => { count(); const { item, on } = ev.detail; snd.note(on ? 780 : 300, .06); hint(on ? `${item.t} is in your briefcase.` : `${item.t} is out of your briefcase.`, 2600); });

/* ---------- the gallery ---------- */
let galUI; async function goGallery(a) {
  await ready; try { galUI ||= gallery({ el: galEl, data: DB.gallery, tv: TV, calm, store, snd, hint, isKept, keep, onshow: () => dispatchEvent(new Event('show')), onclose: () => { if (stage) stage.paused = false; if (tv.classList.contains('on')) { TV && $('.tile', tv).focus({ preventScroll: true }); return; } land(); focusSpot(); } }); if (sheet.classList.contains('on')) hide(sheet); if (cityEl.classList.contains('on')) cityUI.close(true); galUI.open(a); tabs('gallery'); if (stage) stage.paused = true; } catch (err) { galUI = null; open('works'); }
}

/* ---------- the city ---------- */
let cityUI; async function goCity(a) { await ready; cityUI ||= guide({ el: cityEl, db: DB.city, tv: TV, calm, store, snd, stage, hint, isKept, keep: v => keep(venueItem(v)), onlist: h => { open('places:' + h); }, onclose: () => { if (tv.classList.contains('on')) { TV && $('.tile', tv).focus({ preventScroll: true }); return; } land(); focusSpot(); } }); if (sheet.classList.contains('on')) hide(sheet); if (galEl.classList.contains('on')) galUI.close(true); tabs('city'); return cityUI.open(a); }

/* ---------- pages ---------- */
async function open(ref, { replace } = {}) {
  await ready; const i = ref.indexOf(':'), k = i < 0 ? ref : ref.slice(0, i), a = i < 0 ? undefined : ref.slice(i + 1);
  if (ref[0] === '@') { closeAll(); return enter(ref.slice(1)); }
  if (k === 'game') return playGame(); if (k === 'city') return goCity(a); if (k === 'gallery') return goGallery(a); if (k === 'vaultdoor') return vaultDoor(); if (k === 'vault' && !store.get('open', false)) return vaultDoor();
  const pg = PAGES[k]; if (!pg) return; const p = pg(a), box = $('.page', sheet);
  if (sheet.hidden) { retFocus = document.activeElement; hist = []; }
  else if (!replace) hist[hist.length - 1].y = box.scrollTop;
  if (!replace) hist.push({ ref, y: 0 });
  sheet.className = `layer ${p.cls || ''} ${p.small ? 'small' : ''} ${p.wide ? 'wide' : ''}`; $('.bar span', sheet).textContent = p.t; sheet.setAttribute('aria-label', p.t); $('.bk1', sheet).style.visibility = hist.length > 1 ? '' : 'hidden';
  box.innerHTML = p.h; box.scrollTop = 0; keepable(ref, k, a, p); show(sheet); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
  const t = $('h2', box); (TV ? $('button,a', box) || t : t || box)?.focus({ preventScroll: true }); if (TV) box.scrollTop = 0; tabs(k); snd.note(420, .03);
}
function show(l) { l.hidden = false; void l.offsetWidth; l.classList.add('on'); root.classList.add('has-' + l.id); if (stage) stage.paused = (l === tv && stage.cam.k > .1 && false) || l === game; }
function hide(l) { if (l.hidden) return; l.classList.remove('on'); root.classList.remove('has-' + l.id); setTimeout(() => { if (!l.classList.contains('on')) l.hidden = true; }, calm ? 0 : 420); if (l === sheet) { setTimeout(() => { if (!sheet.classList.contains('on')) $('.page', sheet).innerHTML = ''; }, 420); tabs(tv.classList.contains('on') ? 'tv' : ''); } if (stage) stage.paused = galEl.classList.contains('on') || cityEl.classList.contains('on'); }
const topLayer = () => [lamp, game, safe, sheet, map, galEl, cityEl, tv].find(l => l.classList.contains('on'));
function back() {
  const l = topLayer();
  if (l === sheet && hist.length > 1) { hist.pop(); const h = hist[hist.length - 1]; open(h.ref, { replace: 1 }).then(() => { $('.page', sheet).scrollTop = h.y; }); return; }
  if (l === lamp) return light(); if (l === galEl) return galUI.back(); if (l === cityEl) return cityUI.back();
  if (l === sheet) { hide(sheet); if (cityEl.classList.contains('on') || galEl.classList.contains('on')) return; if (!tv.classList.contains('on')) land(); retFocus?.focus?.({ preventScroll: true }); return; }
  if (l === tv) return tvStop(); if (l === map) return closeMap();
  if (l === game) { hide(game); $('iframe', game)?.remove(); land(); return focusSpot(); } if (l === safe) { hide(safe); land(); return focusSpot(); }
  if (dark) return lights(); if (here !== 'living') return enter('living');
}
function closeAll() { if (cityEl.classList.contains('on')) cityUI.close(true); if (galEl.classList.contains('on')) galUI.close(true); [lamp, game, safe, sheet, map, tv].forEach(hide); land(); tabs(''); }
const focusSpot = () => { const o = at || {}; (spots.pos?.find(s => s.o.id === o.id)?.el || $('.spot:not(.off)', spots))?.focus({ preventScroll: true }); };
function tabs(k) { $$('#tabs button').forEach(b => b.classList.toggle('on', k === 'tv' ? b.dataset.act === 'tv' : k ? b.dataset.go === k || (b.dataset.go === 'index' && !['city', 'briefcase', 'gallery'].includes(k)) || (b.dataset.act === 'house' && k === 'gallery') : b.dataset.act === 'house')); }

/* ---------- television ---------- */
let tvOn = 0, tvBuilt, artN = 0, artSrc = '';
async function screenArt() { // the set keeps playing in the room after you walk away
  const c = document.createElement('canvas'); c.width = 512; c.height = 288; const x = c.getContext('2d'), P = () => (DB.gallery.shows.find(s => s.id === store.get('show', '')) || DB.gallery.shows[0]).tv, get = () => Promise.all(P().map(p => stage.image(p).catch(() => null))); await ready; let L = (await get()).filter(Boolean), t0 = 0; addEventListener('show', () => get().then(m => { L = m.filter(Boolean); }));
  const paint = () => { if (here === 'living' && !document.hidden && !tv.classList.contains('on')) { const t = performance.now() / 5200, i = Math.floor(t) % L.length, f = t % 1, d = (m, z, a) => { const s = Math.max(512 / m.width, 288 / m.height) * z; x.globalAlpha = a; x.drawImage(m, (512 - m.width * s) / 2, (288 - m.height * s) * .3, m.width * s, m.height * s); }; d(L[i], 1 + f * .08, 1); if (f > .86) d(L[(i + 1) % L.length], 1, (f - .86) / .14); x.globalAlpha = 1; stage.upload(stage.screen, c); } t0 = setTimeout(paint, calm ? 5000 : TV ? 140 : 66); }; paint();
}
function buildTV() {
  if (tvBuilt) return; tvBuilt = 1; const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  $('.rows', tv).innerHTML = channels().map(([t, L]) => `<section><h3>${t}</h3><div class="rail">${L.map(i => { const c = i.app ? 'app' : i.poster ? 'poster' : i.sq ? 'sq' : ''; const at = `class="tile ${c}" data-t="${esc(i.t)}" data-s="${esc(i.s || '')}" data-img="${esc(i.img || '')}"`; const inner = i.app ? `<b class="logo ${i.app}"><img src="img/logo/${i.app}.svg" alt="${esc(i.t)}">${i.name ? `<span aria-hidden="true">${esc(i.t)}</span>` : ''}</b>` : `<img src="${esc(i.img)}" alt="" loading="lazy"><b>${esc(i.t)}</b>${i.tag ? `<small>${esc(i.tag)}</small>` : ''}`; return i.href ? `<a ${at} href="${esc(i.href)}" target="_blank" rel="noopener">${inner}</a>` : `<button ${at} data-go="${esc(i.go)}">${inner}</button>`; }).join('')}</div></section>`).join('');
  const feature = el => { const d = el.dataset; $('.tvhead h2').textContent = d.t; $('.tvhead p').textContent = d.s.length > 170 ? d.s.slice(0, d.s.lastIndexOf(' ', 165)) + '…' : d.s; if (d.img === artSrc) return; artSrc = d.img; const A = $$('.art img'), n = A[artN ^= 1], o = A[artN ^ 1]; n.onload = () => { n.classList.add('on'); o.classList.remove('on'); }; n.src = d.img; };
  tv.addEventListener('focusin', ev => { const el = ev.target.closest('.tile'); if (!el) return; feature(el); if (root.classList.contains('keys') || TV) { const b = calm ? 'auto' : 'smooth', rail = el.parentNode, sec = rail.parentNode; $('.rows', tv).scrollTo({ top: sec.offsetTop, behavior: b }); rail.scrollTo({ left: el.offsetLeft - rail.clientWidth * .045 - (el.offsetLeft > rail.clientWidth * .7 ? rail.clientWidth * .3 : 0), behavior: b }); } });
  tv.addEventListener('pointerover', ev => { const el = ev.target.closest('.tile'); if (el && ev.pointerType === 'mouse') feature(el); }); feature($('.tile', tv));
}
async function tvStart(o) {
  await ready; buildTV(); clock();
  if (here !== 'living' && stage) { closeAll(); await enter('living'); } hide(sheet);
  if (stage) { o ||= ROOMS.living.items[0]; stage.aim(51, 27, 0); at = o; snd.clunk(); if (!tvOn) { tvOn = 1; await stage.tween({ tv: 1 }, 950, ease.io); } spots.classList.add('hide'); stage.cam.ox = .5; stage.cam.oy = .5; stage.tween({ warp: .45 }, 1000, ease.in); await stage.tween({ k: .72, zoom: 1.9 }, 1050, ease.in); }
  show(tv); tabs('tv'); if (stage) stage.cam.warp = 0; if (TV || root.classList.contains('keys')) $('.tile', tv).focus({ preventScroll: true });
}
async function tvStop() { hide(tv); tabs(''); if (stage) { stage.cam.warp = .4; stage.tween({ warp: 0 }, 900, ease.out); await land(); } spots.classList.remove('hide'); at = ROOMS.living.items[0]; if (TV || root.classList.contains('keys')) focusSpot(); }
const clock = () => { $('#clock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }; setInterval(clock, 20000);

/* ---------- moving around: this floor in the dock, every floor in the elevator ---------- */
const SHORT = { living: 'Living room', kitchen: 'Kitchen', study: 'Study', closet: 'Closet', bedroom: 'Bedroom', bath: 'Bath', gallery: 'Gallery', musiclounge: 'Music', cinema: 'Cinema', gym: 'Gym', barbershop: 'Barber', rooftop: 'Skyline Club', arrival: 'The hotel', city: 'Charlotte' };
const MARK = ['R', '28', '27', '26', 'L'], floorOf = id => FLOORS.findIndex(f => f[1].includes(id));
function dock() {
  const f = floorOf(here), L = FLOORS[f][1], box = $('#rooms'); $('#blift b').textContent = MARK[f]; $('#blift').setAttribute('aria-label', `Elevator. You are on ${FLOORS[f][0]}. Choose a floor`);
  if (box.dataset.f !== String(f)) { box.dataset.f = f; box.innerHTML = L.map(id => `<button data-room="${id}">${SHORT[id]}</button>`).join(''); }
  $$('button', box).forEach(b => { const on = b.dataset.room === here; b.toggleAttribute('aria-current', on); if (on) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); });
}
let riding = false;
async function ride(id) {
  if (busy || riding) return; if (map.classList.contains('on')) hide(map); if (id === here) return;
  if (BEYOND[id]) return open(id); const a = floorOf(here), b = floorOf(id);
  if (a === b || calm || !stage) return enter(id, ROOMS[here].doors.find(d => d.to === id));
  riding = true; const el = $('#lift'), n = $('b', el), next = stage.load(id); next.catch(() => {}); n.textContent = MARK[a]; el.classList.add('on'); root.classList.add('melt'); spots.classList.add('hide'); snd.clunk(); stage.tween({ zoom: 1.25 }, 700, ease.in); await wait(480);
  try { for (let i = a; i !== b;) { i += Math.sign(b - a); await wait(190); n.textContent = MARK[i]; snd.note(520, .03); } await next; await jump(id); try { history.replaceState(null, '', location.pathname + location.search + '#' + (TV ? 'tv-' : '') + id); } catch {} await wait(220); }
  catch { spots.classList.remove('hide'); stage.tween({ zoom: 1 }, 300); hint('The elevator is stuck. Try it again.'); }
  root.classList.remove('melt'); el.classList.remove('on'); snd.whoosh(); riding = false;
}
function cab() {
  const im = id => BEYOND[id]?.[1] || `img/rooms/${id}.webp`;
  $('.house', map).innerHTML = `<div class="words">${FLOORS.map(([n, L], i) => `<section aria-label="${n}"><h3 aria-hidden="true">${MARK[i]}</h3><div>${L.map(id => `<button data-room="${id}"${id === here ? ' aria-current="true"' : ''}>${SHORT[id]}</button>`).join('')}</div></section>`).join('')}</div>${phone() ? '' : `<img class="peek on" src="${im(here)}" alt=""><img class="peek" alt="">`}<p>${allFound()} of ${total} things found</p>`;
  if (!phone()) map.peek = ev => { const id = ev.target.closest?.('[data-room]')?.dataset.room; if (!id || map.dataset.p === id) return; map.dataset.p = id; const [a, b] = $$('.peek', map), n = a.classList.contains('on') ? b : a, o = n === a ? b : a; n.onload = () => { if (map.dataset.p !== id) return; n.classList.add('on'); o.classList.remove('on'); }; n.src = im(id); };
}
['pointerover', 'focusin'].forEach(k => map.addEventListener(k, ev => map.classList.contains('panel') && map.peek?.(ev)));

/* ---------- the house, cut open ---------- */
function openMap() {
  map.classList.toggle('panel', !TV); if (!TV) { if (map.classList.contains('on')) return closeMap(); map.dataset.p = here; cab(); show(map); snd.note(300, .05); return $('[aria-current]', map).focus({ preventScroll: true }); }
  $('.house', map).innerHTML = FLOORS.map(([n, L]) => `<div class="fl" data-n="${n}">${L.map(id => `<button data-room="${id}" class="${id === here ? 'here' : ''}" style="background-image:url(${BEYOND[id]?.[1] || `img/rooms/${id}-s.webp`})"><span>${BEYOND[id]?.[0] || ROOMS[id].name}</span></button>`).join('')}</div>`).join('');
  show(map); const h = $('.house', map), c = $('.here', map), a = c.getBoundingClientRect(), b = h.getBoundingClientRect();
  const s = Math.max(innerWidth / a.width, innerHeight / a.height), ox = a.left + a.width / 2 - b.left, oy = a.top + a.height / 2 - b.top;
  h.zoomFrom = el => { const r = el.getBoundingClientRect(), hb = h.getBoundingClientRect(), z = Math.max(innerWidth / r.width, innerHeight / r.height); return { transformOrigin: `${r.left + r.width / 2 - hb.left}px ${r.top + r.height / 2 - hb.top}px`, transform: `translate(${innerWidth / 2 - (r.left + r.width / 2)}px,${innerHeight / 2 - (r.top + r.height / 2)}px) scale(${z})` }; };
  h.animate([{ transformOrigin: `${ox}px ${oy}px`, transform: `translate(${innerWidth / 2 - (a.left + a.width / 2)}px,${innerHeight / 2 - (a.top + a.height / 2)}px) scale(${s})` }, { transformOrigin: `${ox}px ${oy}px`, transform: 'none' }], { duration: calm ? 1 : 950, easing: 'cubic-bezier(.65,0,.2,1)' }); snd.whoosh(); c.focus({ preventScroll: true });
}
function closeMap(id) {
  if (map.classList.contains('panel')) { hide(map); return $('#blift').focus({ preventScroll: true }); }
  const el = id ? $(`[data-room=${id}]`, map) : $('.here', map), k = $('.house', map).zoomFrom(el);
  snd.whoosh(); const an = $('.house', map).animate([{ transformOrigin: k.transformOrigin, transform: 'none' }, k], { duration: calm ? 1 : 800, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
  an.finished.then(async () => { if (BEYOND[id]) open(id); else if (id && id !== here) await jump(id); hide(map); if (TV && !BEYOND[id]) setTimeout(focusFirst, 60); setTimeout(() => an.cancel(), 450); });
}
async function jump(id) { if (!stage) return enter(id); const r = await stage.load(id); here = id; stage.tweens = []; stage.show(r, ROOMS[id]); Object.assign(stage.cam, { k: 0, zoom: 1.12, warp: 0, fade: 1, tv: id === 'living' ? tvOn : 0 }); furnish(); spots.classList.remove('hide'); stage.tween({ zoom: 1 }, 1100, ease.out); if (TV) setTimeout(focusFirst, 500); }

/* ---------- the vault ---------- */
let dial = '';
function vaultDoor() {
  if (store.get('open', false)) return open('vault');
  dial = ''; safe.innerHTML = `<div class="box"><h2>The vault</h2><p>${digits.some(d => d) ? 'What you have so far: ' + digits.map(d => d ?? '_').join(' ') : 'Four numbers. They are hidden in four rooms, and they only show in the dark.'}</p><output aria-live="polite">_ _ _ _</output><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}<button data-act="back">Leave</button><button data-n="0">0</button><button data-n="x">Clear</button></div></div>`;
  show(safe); $('[data-n="1"]', safe).focus({ preventScroll: true });
}
async function press(n) {
  const o = $('output', safe); dial = n === 'x' ? '' : (dial + n).slice(0, 4); snd.note(200 + dial.length * 60, .06, .1); o.textContent = [0, 1, 2, 3].map(i => dial[i] || '_').join(' ');
  if (dial.length < 4) return; await wait(350);
  if (dial === CODE) { store.set('open', true); snd.clunk(); safe.classList.add('opened'); await wait(900); hide(safe); safe.classList.remove('opened'); open('vault'); }
  else { o.classList.remove('no'); void o.offsetWidth; o.classList.add('no'); dial = ''; await wait(500); o.textContent = '_ _ _ _'; }
}
function playGame() { if (!$('iframe', game)) { const f = document.createElement('iframe'); f.src = 'game/index.html?embed=1'; f.title = 'After Hours, a boxing game'; game.append(f); f.onload = () => f.focus(); } hide(sheet); show(game); }

/* ---------- input ---------- */
document.addEventListener('click', ev => {
  const s = ev.target.closest('.spot'); if (s) { const p = spots.pos.find(q => q.el === s); return p.o.go && p.o.to ? (fly(p.o), open(p.o.go)) : p.o.to ? enter(p.o.to, p.o) : phone() && !calm ? (s.classList.add('say'), setTimeout(() => touch(p.o, s), 240), setTimeout(() => s.classList.remove('say'), 1100)) : touch(p.o, s); }
  const b = ev.target.closest('[data-mood],[data-c2],[data-drop],[data-go],[data-act],[data-room],[data-n],[data-yt],[data-look],.redact'); if (!b) { if (ev.target.closest('#map.panel')) closeMap(); return; } const d = b.dataset;
  if (b.tagName === 'A' && b.classList.contains('skip')) ev.preventDefault();
  if (d.mood) return setMood(+d.mood); if (d.c2) return deskTurn(() => tell(DB.city, d.c2)); if (d.drop) { keep(kept().find(i => i.ref === d.drop)); return open('briefcase', { replace: 1 }); }
  if (d.room && (b.closest('#dock') || map.classList.contains('panel') && b.closest('#map'))) return ride(d.room);
  if (d.room) return d.room === here ? closeMap() : closeMap(d.room); if (d.n !== undefined && b.closest('#safe')) return press(d.n);
  if (d.yt) return open('play:' + d.yt + '|' + d.t); if (d.look) { const L = d.look; $('#look').innerHTML = lookView(L.split(',')); const cur = $$('#look [aria-pressed=true]').length ? $('#look img').getAttribute('src').match(/look\/(.+)\.webp/)[1].split('-').join(',') : L; hist[hist.length - 1].ref = 'look:' + cur; keepable('look:' + cur, 'look', cur, {}); $(`[data-look="${L}"]`)?.focus({ preventScroll: true }); return snd.note(500, .04); }
  if (b.classList.contains('redact')) { b.textContent = d.why; b.classList.add('lift'); return snd.clunk(); }
  if (d.go) { if (d.go[0] === '@' && d.go.slice(1) === here) return closeAll(); if (b.closest('#tabs')) { hide(tv); spots.classList.remove('hide'); hist = []; if (sheet.classList.contains('on')) { hide(sheet); sheet.hidden = true; } } return open(d.go); }
  ({ back, close: () => { hist = hist.slice(0, 1); back(); }, map: openMap, lights, light, keep: () => { if (holding) { keep(holding); keepLabel(); } }, tv: () => tv.classList.contains('on') ? hide(sheet) : tvStart(), house: closeAll,
    sound: () => { const o = snd.toggle(); $$('[data-act=sound]').forEach(b => { b.setAttribute('aria-pressed', o); b.textContent = o ? 'Sound on' : 'Sound'; }); },
    turn: () => { b.classList.toggle('side'); snd.note(360, .04); },
    follow: () => { store.set('follow', 1); b.textContent = 'Following'; $('#followed').textContent = 'Kept on this device. When the file is unsealed, you will see it the next time you walk in.'; } })[d.act]?.();
});
function deskTurn(f) { f(); const box = $('.page', sheet); box.innerHTML = PAGES.concierge().h; box.classList.remove('in'); const t = $('.deskt', box); t.scrollTop = t.scrollHeight; const plan = $('.plan', box); if (plan) plan.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); ($('.picks button', box) || $('.acts .btn', box))?.focus({ preventScroll: true }); snd.note(420, .03); }
document.addEventListener('submit', ev => { if (!ev.target.matches('.ask')) return; ev.preventDefault(); const v = $('#ask').value; if (v.trim()) deskTurn(() => ask(DB.city, v)); });
let signing = 0; document.addEventListener('click', ev => { if (ev.target.closest?.('[data-spot]')) signing = 1; }); document.addEventListener('visibilitychange', () => { if (signing && !document.hidden) { signing = 0; const f = $('.albump iframe', sheet); if (f) f.src = f.src; } });
const pour = ev => { const b = ev.target.closest?.('[data-pour]'); if (b) $$('.pour7 img', sheet).forEach((m, i) => m.classList.toggle('on', i === +b.dataset.pour)); }; document.addEventListener('pointerover', pour); document.addEventListener('focusin', pour);
document.addEventListener('change', ev => { if (ev.target.id === 'owner') { store.set('name', ev.target.value.trim()); open('briefcase', { replace: 1 }); } });
document.addEventListener('input', ev => { if (ev.target.id === 'find') { $('#hits').innerHTML = search(ev.target.value); } });

const cv = $('#gl'); let grab = null;
const st = $('#stage');
st.addEventListener('pointerdown', ev => { if (ev.target.closest('.spot') || !stage) return; grab = { x: ev.clientX, y: ev.clientY, dx: stage.dragT.x, dy: stage.dragT.y }; st.setPointerCapture(ev.pointerId); aimTorch(ev); });
const aimTorch = ev => { if (stage) stage.torch = { x: ev.clientX / innerWidth, y: (ev.clientY - (ev.pointerType === 'touch' ? 50 : 0)) / innerHeight }; };
addEventListener('pointermove', ev => { if (!stage) return; if (ev.pointerType === 'mouse') stage.ptrT = { x: ev.clientX / innerWidth * 2 - 1, y: 1 - ev.clientY / innerHeight * 2 }; if (ev.pointerType === 'mouse' || grab) aimTorch(ev); if (grab && !at && stage.P) { const k = 2 / stage.P.zoom / innerHeight; stage.dragT.x = grab.dx - (ev.clientX - grab.x) * k * 1.15; stage.dragT.y = grab.dy + (ev.clientY - grab.y) * k * 1.15; } });
addEventListener('pointerup', () => { grab = null; }); addEventListener('pointercancel', () => { grab = null; });
addEventListener('pointerdown', () => root.classList.remove('keys'), true);
let wz = 1; st.addEventListener('wheel', ev => { if (!stage || at) return; ev.preventDefault(); wz = Math.min(2.4, Math.max(1, wz * Math.exp(-ev.deltaY * .0016))); stage.tween({ zoom: wz }, 320, ease.out); }, { passive: false });
let pinch; st.addEventListener('touchmove', ev => { if (ev.touches.length < 2 || !stage) return; ev.preventDefault(); grab = null; const [a, b] = ev.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); pinch ||= { d, z: wz }; wz = Math.min(2.4, Math.max(1, pinch.z * d / pinch.d)); stage.cam.zoom = wz; }, { passive: false }); st.addEventListener('touchend', () => { pinch = null; });

// one way of moving for the arrow keys and the remote: go to whatever is nearest in that direction
// a remote outside this frame can take the focus with it, so remember where it was
let last = null; document.addEventListener('focusin', ev => { last = ev.target; });
const focused = () => document.activeElement && document.activeElement !== document.body ? document.activeElement : last?.isConnected ? last : document.body;
function move(dx, dy) {
  root.classList.add('keys'); const L = topLayer(), box = L || document.body, cur = focused();
  let all = $$('button,a[href],input,summary,audio,iframe', box).filter(n => n.offsetParent !== null && n.tabIndex >= 0 && !(n.closest('.layer') && n.closest('.layer') !== L) && !n.classList.contains('skip') && getComputedStyle(n).visibility !== 'hidden');
  if (!all.length) return; if (!all.includes(cur)) return all[0].focus({ preventScroll: !L });
  const c = cur.getBoundingClientRect(), pt = n => { const r = n.getBoundingClientRect(); return n.classList.contains('spot') ? { l: r.left, t: r.top, r: r.left, b: r.top } : { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, a = cur.classList.contains('spot') ? pt(cur) : { l: c.left, t: c.top, r: c.right, b: c.bottom }; let best, bs = 1e9;
  const railed = cur.closest('.rail'); if (railed && dy) { const rows = $$('.rail', tv), n = rows[rows.indexOf(railed) + dy]; if (n) { const m = (a.l + a.r) / 2; return $$('.tile', n).sort((p, q) => Math.abs(mid(p) - m) - Math.abs(mid(q) - m))[0].focus({ preventScroll: true }); } }
  for (const n of all) { if (n === cur) continue; if (railed && dx && n.closest('.rail') !== railed) continue; const b = pt(n), ax = (a.l + a.r) / 2, ay = (a.t + a.b) / 2, bx = (b.l + b.r) / 2, by = (b.t + b.b) / 2; const f = dx ? (bx - ax) * dx : (by - ay) * dy; if (f < 4) continue; const gap = dx ? Math.max(0, dx > 0 ? b.l - a.r : a.l - b.r) : Math.max(0, dy > 0 ? b.t - a.b : a.t - b.b), off = dx ? Math.max(0, Math.max(b.t - a.b, a.t - b.b)) + Math.abs(by - ay) * .3 : Math.max(0, Math.max(b.l - a.r, a.l - b.r)) + Math.abs(bx - ax) * .3; const s = gap + off * 2.2; if (s < bs) { bs = s; best = n; } }
  const pg = $('.page', sheet);
  if (L === sheet && dy) { const h = pg.clientHeight; if (!best || bs > h * .55) return pg.scrollBy({ top: dy * h * .55, behavior: calm ? 'auto' : 'smooth' }); }
  if (best) { best.focus({ preventScroll: !L }); if (L === sheet) best.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); } else if (L === sheet && dy) pg.scrollBy({ top: dy * 300, behavior: 'smooth' });
}
const mid = n => { const r = n.getBoundingClientRect(); return (r.left + r.right) / 2; };
const focusFirst = () => { if (topLayer()) return; root.classList.add('keys'); ($('.spot.big:not(.off)', spots) || $('.spot:not(.off)', spots))?.focus({ preventScroll: true }); };
// the remote runs the film on a TV: OK pauses, left and right skip ten seconds
const film = { t: 0, on: 1 }; const reel = (func, ...args) => $('iframe.vidp', sheet)?.contentWindow?.postMessage(JSON.stringify(func ? { event: 'command', func, args } : { event: 'listening', id: 1 }), '*');
addEventListener('message', ev => { if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(ev.origin)) return; try { const i = JSON.parse(ev.data).info; if (i?.currentTime != null) film.t = i.currentTime; if (i?.playerState != null) film.on = i.playerState !== 2 && i.playerState !== 0; } catch {} });
if (TV) sheet.addEventListener('load', ev => { if (ev.target.matches?.('iframe.vidp')) { film.t = 0; film.on = 1; reel(); } }, true);
function key(k, held) {
  if (TV && topLayer() === sheet && $('iframe.vidp', sheet)) { if (k === 'Select' || k === 'Enter' || k === ' ' || k === 'MediaPlayPause') { reel(film.on ? 'pauseVideo' : 'playVideo'); film.on = !film.on; return true; } if (k === 'ArrowLeft' || k === 'ArrowRight') { film.t = Math.max(0, film.t + (k === 'ArrowLeft' ? -10 : 10)); reel('seekTo', film.t, true); return true; } if (k === 'ArrowUp' || k === 'ArrowDown') return true; }
  const typing = document.activeElement?.matches?.('input');
  if (!typing && topLayer() === cityEl && cityUI?.key(k, held)) return true; if (!typing && topLayer() === galEl && galUI?.key(k)) return true;
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (m) { if (typing && m[0]) return false; move(...m); return true; }
  if (k === 'Escape' || k === 'GoBack' || k === 'BrowserBack' || (k === 'Backspace' && !typing)) { back(); return true; }
  if (k === 'TV') { tv.classList.contains('on') ? (closeAll(), spots.classList.remove('hide'), focusSpot()) : tvStart(); return true; }
  if (k === 'Select') { focused().click(); return true; } if (k === 'Menu' || k === 'ContextMenu' || (k === 'm' && !typing)) { topLayer() === map ? closeMap() : !topLayer() && openMap(); return true; } if (k === 'c' && !typing) { if (!topLayer()) light(); return true; } if ((k === 'l' || k === 'MediaPlayPause') && !typing) { if (!topLayer()) lights(); return true; }
  return false;
}
addEventListener('keydown', ev => { if (ev.metaKey || ev.ctrlKey || ev.altKey) return; if (ev.key === 'Tab') root.classList.add('keys'); const k = ev.keyCode === 4 ? 'GoBack' : ev.keyCode === 23 ? 'Select' : ev.key; if (key(k, !!ev.type && ev.isTrusted !== undefined)) ev.preventDefault(); });
addEventListener('message', ev => { if (ev.source === parent && ev.data?.remote) key(ev.data.remote); });
spots.addEventListener('focusin', ev => { const p = spots.pos.find(q => q.el === ev.target); if (!p || !stage || !root.classList.contains('keys')) return; const r = stage.project(p.o.x, p.o.y); if (r) stage.torch = { x: r.x / stage.w, y: r.y / stage.h }; stage.dragT.x = (p.o.x / 100 - .5) * stage.room.asp * (phone() ? 1 : .55); stage.dragT.y = (.5 - p.o.y / 100) * .55; stage.ptrT = { x: (p.o.x - 50) / 50, y: (50 - p.o.y) / 50 }; });

/* ---------- arrive ---------- */
(async () => {
  try { if (/flat/.test(flags)) throw 0; stage = new Stage(cv, { tv: TV, calm }); stage.onframe = place; stage.onlost = () => location.reload(); window.stage = stage; }
  catch { cv.hidden = true; $('#flat').hidden = false; root.classList.add('flat'); $('#load').classList.add('done'); addEventListener('resize', place); }
  const want = location.hash.replace(/^#(tv-?)?/, ''); await enter(ROOMS[want] ? want : 'living'); if (!stage) place(); else screenArt();
  if (!phone() || !store.get('hinted', 0)) hint(TV ? 'Arrows to look around. Select opens. Back steps out.' : phone() ? 'Drag to look around. Tap the lights.' : 'Drag to look around. Click what catches your eye.', 6500); store.set('hinted', 1);
})();
