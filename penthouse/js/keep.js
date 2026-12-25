// What a visitor keeps, and the concierge who plans the night. One collection for both, stored on the device.
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pp-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pp-' + k, JSON.stringify(v)); } catch {} } };
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), tidy = s => String(s).replace(/\s*[—–]\s*/g, ', ');
export const kept = () => store.get('case', []);
export const isKept = ref => kept().some(i => i.ref === ref);
export const night = () => store.get('night', null);
export function keep(item) { const L = kept(), i = L.findIndex(x => x.ref === item.ref); if (i < 0) L.unshift(item); else L.splice(i, 1); store.set('case', L); dispatchEvent(new CustomEvent('kept', { detail: { item, on: i < 0 } })); return i < 0; }
export const venueItem = v => ({ ref: 'city:v' + v.id, t: v.name, s: v.cat, img: v.photo || (v.img ? `img/city/${v.img}.webp` : ''), k: 'Charlotte' });

/* ---------- the briefcase ---------- */
const HOME = [['city', 'Find a table', 'img/me/charlotte.webp'], ['drinks', 'Pick a drink', 'img/pour/0.webp'], ['style', 'Lay out a look', 'img/look/navy.webp'], ['gallery', 'Walk the gallery', 'img/art/001-ballroom.webp']];
export function briefcase(house) {
  const L = kept(), N = night(), who = store.get('name', ''), G = [...new Set(L.map(i => i.k))], pic = i => i.img ? `<img src="${e(i.img)}" alt="" loading="lazy">` : `<span class="blank">${e(i.t)}</span>`;
  return `<header class="lid"><h2 tabindex="-1">${who ? e(who) + (/s$/i.test(who) ? '’' : '’s') + ' briefcase' : 'Your briefcase'}</h2><label class="owner"><span>Name on the handle</span><input id="owner" autocomplete="off" maxlength="24" value="${e(who)}" placeholder="Your name"></label></header>
  ${N ? `<section class="tonight"><h3>The list for the night</h3><div class="stops">${N.map(s => `<button data-go="city:v${s.id}">${s.photo ? `<img src="${e(s.photo)}" alt="" loading="lazy">` : `<span class="blank">${e(s.name)}</span>`}<small>${e(s.when)}</small><b>${e(s.name)}</b></button>`).join('')}</div><button class="btn" data-go="city:d${N[0].id}">Drive the night</button><button class="btn ghost" data-go="concierge">Change it with the concierge</button></section>` : ''}
  ${L.length ? G.map(g => `<section><h3>${e(g)}</h3><div class="tray">${L.filter(i => i.k === g).map(i => `<div class="held"><button data-go="${e(i.ref)}">${pic(i)}<b>${e(i.t)}</b>${i.s ? `<small>${e(i.s)}</small>` : ''}</button><button class="drop" data-drop="${e(i.ref)}" aria-label="Take ${e(i.t)} out">Take out</button></div>`).join('')}</div></section>`).join('')
    : `<p class="lede">Empty for now. Press Keep on anything you like in the hotel or out in the city, and it travels in here.</p><div class="tray start">${HOME.map(h => `<div class="held"><button data-go="${h[0]}"><img src="${h[2]}" alt=""><b>${h[1]}</b></button></div>`).join('')}</div>`}
  <section class="hidden-things"><h3>Found in the house</h3><p>${house.found} of ${house.total} things opened. Vault numbers: ${house.digits.map(d => d ?? '_').join(' ')}</p>${N ? '' : '<button class="btn" data-go="concierge">Ask the concierge for a plan</button>'}</section>
  <p class="quiet">This briefcase is stored on this device.</p>`;
}

/* ---------- the concierge ---------- */
const WHO = [['date', 'A date'], ['friends', 'Friends'], ['business', 'Business'], ['solo', 'Just me']], END = [['dinner', 'Dinner, then home'], ['one', 'Dinner and one drink'], ['late', 'All night']];
const FIT = { date: ['date-night'], friends: ['group-dining', 'after-work', 'late-night', 'live-music'], business: ['business-dinner', 'client-entertainment'], solo: ['after-work', 'solo-coffee'] };
const LIKE = { steak: /steak|chop/i, seafood: /seafood|oyster|fish/i, cigars: /cigar/i, rooftop: /rooftop/i, wine: /wine/i, music: /live music|jazz|band/i, speakeasy: /speakeasy|hidden/i, cocktails: /cocktail/i, italian: /italian|pasta/i, sushi: /sushi|japanese|omakase/i };
const HOODS = { uptown: /uptown|downtown|ward/i, 'south-end': /south ?end|dilworth/i, 'myers-park': /myers|south ?park|eastover/i, 'plaza-midwood': /plaza|midwood|elizabeth/i, noda: /noda|optimist/i, ballantyne: /ballantyne|piper|steele/i, 'west-charlotte': /west ?side|west charlotte|wesley|camp north/i };
let S = null; const fresh = () => ({ who: '', hood: '', end: '', like: [], say: [], n: 0, plan: null, text: false, no: [] });
const all = db => db.flatMap(c => c.venues.map(v => ({ ...v, hood: c.id, area: c.name.split(' / ')[0] })));
function pick(db, kind, near, used) {
  const eat = v => /Restaurant|Steak/.test(v.cat), bar = v => /Cocktail|Wine|Rooftop|Speakeasy/.test(v.cat), late = v => /Cigar|Live Music/.test(v.cat) || bar(v) && v.filters.includes('late-night'), hay = v => v.name + v.cat + v.desc + v.filters;
  const ok = all(db).filter(v => ({ eat, bar, late })[kind](v) && !v.soon && v.id !== 83 && !used.includes(v.id) && !S.no.includes(v.id) && !/member|private/i.test(v.access || ''));
  const heart = S.hood ? ok.filter(v => v.hood === S.hood) : [], hx = heart.reduce((n, v) => n + v.x, 0) / (heart.length || 1), hy = heart.reduce((n, v) => n + v.y, 0) / (heart.length || 1), mine = { eat: ['steak', 'seafood', 'italian', 'sushi'], bar: ['rooftop', 'wine', 'cocktails', 'speakeasy'], late: ['cigars', 'music'] }[kind].concat(kind === 'late' ? ['speakeasy', 'rooftop'] : []);
  const score = v => FIT[S.who || 'date'].filter(f => v.filters.includes(f)).length * 2 + S.like.filter(l => mine.includes(l) && LIKE[l].test(v.cat + ' ' + v.name)).length * 45 + S.like.filter(l => LIKE[l].test(hay(v))).length * 3 + (S.hood && v.hood === S.hood ? 30 : 0) + (v.photo ? 1.2 : 0) - (heart.length ? Math.hypot(v.x - hx, v.y - hy) / 900 : 0) - (near ? Math.hypot(v.x - near.x, v.y - near.y) / 550 : 0) + ((v.id * 7 + S.n * 13) % 10) / 9;
  return ok.sort((a, b) => score(b) - score(a))[0];
}
function build(db) { const a = pick(db, 'eat', null, []), L = []; if (S.end !== 'dinner') { const b = pick(db, 'bar', a, [a.id]); if (S.end === 'late') { const c = pick(db, 'late', a, [a.id, b.id]); L.push([b, 'First, a drink', 'bar'], [a, 'Then dinner', 'eat'], [c, 'Finish here', 'late']); } else L.push([a, 'Dinner', 'eat'], [b, 'One drink after', 'bar']); } else L.push([a, 'Dinner', 'eat']); S.plan = L.filter(x => x[0]).map(([v, when, kind]) => ({ id: v.id, name: v.name, cat: v.cat, price: v.price, photo: v.photo, area: v.area, hood: v.hood, desc: v.desc, access: v.access, x: v.x, y: v.y, when, kind })); }
const question = () => !S.who ? ['Good evening. Who is tonight for?', 'who', WHO] : !S.hood && !S.any ? ['Which side of town?', 'hood', [['any', 'You choose'], ['uptown', 'Uptown'], ['south-end', 'South End'], ['myers-park', 'Myers Park'], ['plaza-midwood', 'Plaza Midwood'], ['noda', 'NoDa']]] : !S.end ? ['And how long are you staying out?', 'end', END] : null;
const miles = P => P.length < 2 ? '' : (P.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - P[i].x, p.y - P[i].y), 0) / 1609 * 1.25).toFixed(1);
export function desk() {
  S ||= fresh(); const q = question(), P = S.plan, who = store.get('name', '');
  const msg = P ? `${who ? who + ', here' : 'Here'} is your night at the Compliment Hotel desk:\n${P.map((s, i) => `${i + 1}. ${s.name}, ${s.area}`).join('\n')}\nCheck hours and book before you go.` : '';
  return `<div class="deskp"><img class="host" src="img/me/concierge.webp" alt="The concierge at the front desk of the Compliment Hotel"><div class="deskt"><h2 tabindex="-1" class="${S.say.length || P ? 'sm' : ''}">The concierge</h2><div class="talk" aria-live="polite">${S.say.map(([m, t]) => `<p class="${m ? 'me' : ''}">${e(t)}</p>`).join('')}${q ? `<p>${e(q[0])}</p>` : ''}</div>
  ${q ? `<div class="picks">${q[2].map(([k, n]) => `<button data-c2="${q[1]}:${k}">${e(n)}</button>`).join('')}</div>` : ''}
  ${P ? `<ol class="plan">${P.map((s, i) => `<li>${s.photo ? `<img src="${e(s.photo)}" alt="">` : `<span class="blank">${e(s.name[0])}</span>`}<div><small>${e(s.when)}</small><b>${e(s.name)}</b><small>${e(s.cat)}, ${e(s.area)}${s.price ? ', ' + e(s.price) : ''}</small><p>${e(tidy(s.desc).replace(/^([^.]*\.)\s.*$/s, '$1'))}</p><span class="mini"><button data-c2="swap:${i}">Swap this</button><button data-go="city:v${s.id}">See it on the map</button></span></div></li>`).join('')}</ol>
    <div class="acts"><button class="btn" data-c2="keep:1">${same() ? 'In your briefcase' : 'Keep this list'}</button><button class="btn ghost" data-go="city:d${P[0].id}">Drive there</button><button class="btn ghost" data-c2="text:1">Text it to me</button><button class="link" data-c2="again:1">Start over</button></div>
    ${S.text ? `<div class="sms"><p>${e(msg).replace(/\n/g, '<br>')}</p></div><a class="btn" href="sms:?&body=${encodeURIComponent(msg)}">Open in Messages</a><p class="quiet">This opens your own messages app with the list filled in. You choose who gets it.</p>` : ''}` : ''}
  <form class="ask"><label for="ask" class="sr">Tell the concierge what you want</label><input id="ask" autocomplete="off" placeholder="${P ? 'Make it South End, with cigars after' : 'Steak with a date in South End, cigars after'}"><button>Ask</button></form></div></div>`;
}
const same = () => { const n = night(); return n && S.plan && n.map(x => x.id).join() === S.plan.map(x => x.id).join(); };
function settle(db) { if (question()) return; build(db); const P = S.plan, m = miles(P); const out = S.hood && P.filter(p => p.hood !== S.hood), home = S.hood && db.find(c => c.id === S.hood).name.split(' / ')[0]; if (out && out.length) S.say.push([0, `${out.map(p => p.name).join(' and ')} ${out.length > 1 ? 'are' : 'is'} outside ${home}. ${out.length > 1 ? 'They are' : 'It is'} the closest match on my list for what you asked.`]);
  S.say.push([0, P.length > 1 ? `Done. ${P.length} stops, about ${m} miles between them. Check hours and book before you go.` : 'Done. One table, one good night. Check hours and book before you go.']); }
export function tell(db, what) { // a button press: who:date, hood:any, end:late, swap:1
  S ||= fresh(); const i = what.indexOf(':'), k = what.slice(0, i), v = what.slice(i + 1);
  if (k === 'who' || k === 'end' || k === 'hood') { const q = question(); S.say.push([0, q[0]], [1, q[2].find(x => x[0] === v)[1]]); if (k === 'hood' && v === 'any') S.any = true; else S[k] = v; settle(db); }
  if (k === 'swap') { const s = S.plan[+v]; S.no.push(s.id); S.n++; const n = pick(db, s.kind, S.plan.find((p, j) => j !== +v) || s, S.plan.map(p => p.id)); if (n) { S.plan[+v] = { ...s, ...n, when: s.when, kind: s.kind }; S.say.push([0, `${n.name} instead of ${s.name}.`]); } else { S.no = []; S.say.push([0, 'That is everywhere I would send you for that. Try another side of town.']); } }
  if (k === 'keep') { store.set('night', S.plan); dispatchEvent(new CustomEvent('kept', { detail: { item: { t: 'The list for the night' }, on: true } })); }
  if (k === 'text') S.text = !S.text; if (k === 'again') S = fresh();
}
export function ask(db, t) { // typed words, read for people, places and appetites
  t = t.trim(); if (!t) return; S ||= fresh(); S.say.push([1, t]); const before = JSON.stringify([S.who, S.hood, S.end, S.like, S.any]);
  if (/\b(date|girl|wife|husband|partner|anniversary|her|him)\b/i.test(t)) S.who = 'date'; else if (/client|business|meeting|deal|boss|team/i.test(t)) S.who = 'business'; else if (/friend|crew|group|guys|boys|girls|birthday/i.test(t)) S.who = 'friends'; else if (/solo|alone|just me|myself/i.test(t)) S.who = 'solo';
  for (const h in HOODS) if (HOODS[h].test(t)) { S.hood = h; S.any = false; } if (/anywhere|you choose|surprise|don.?t care/i.test(t)) { S.hood = ''; S.any = true; }
  if (/all night|late|club|after ?hours|close (it|the)/i.test(t) || /after\b/i.test(t) && /cigar|music|speakeasy/i.test(t)) S.end = 'late'; else if (/drink after|one drink|nightcap|cocktail/i.test(t)) S.end = 'one'; else if (/just dinner|only dinner|early|then home/i.test(t)) S.end = 'dinner';
  const L = Object.keys(LIKE).filter(k => new RegExp(k.replace(/s$/, ''), 'i').test(t)); if (L.length) S.like = L; if (/different|else|another|change|swap|again/i.test(t)) S.n++;
  if (JSON.stringify([S.who, S.hood, S.end, S.like, S.any]) === before && !/different|else|another|change|swap|again/i.test(t)) { S.say.push([0, 'I can plan around who you are with, a side of town, how late you want to go, and things like steak, seafood, cigars, wine, a rooftop or live music.']); return; }
  if (L.length || S.hood) { if (!S.who) S.who = 'date'; if (!S.hood) S.any = true; S.end ||= 'one'; } settle(db);
}
