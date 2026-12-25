// Every page in the house. One set of content, opened from an object, the index, the tab bar or the TV.
import { briefcase, desk } from './keep.js?v=1224g';
export const DB = {};
const names = ['journal', 'laws', 'films', 'food', 'drinks', 'music', 'videos', 'city', 'gallery'];
export const ready = Promise.all(names.map(n => fetch(`data/${n}.json`).then(r => r.json()).then(d => { DB[n] = d; })));

const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const go = (p, inner, cls = '') => `<button class="${cls}" data-go="${e(p)}">${inner}</button>`;
const out = (href, label, cls = 'btn') => `<a class="${cls}" href="${e(href)}" target="_blank" rel="noopener">${label}</a>`;
const img = (src, alt = '', cls = '') => src ? `<img src="${e(src)}" alt="${e(alt)}" class="${cls}" loading="lazy" decoding="async">` : `<span class="noimg ${cls}">${e(alt)}</span>`;
const head = (t, sub) => `<header class="ph"><h2 tabindex="-1">${e(t)}</h2>${sub ? `<p class="lede">${e(sub)}</p>` : ''}</header>`;
const bar = (label, why) => `<button class="redact" data-why="${e(why)}" aria-label="${e(label)}, redacted. Select to ask.">${'&nbsp;'.repeat(16)}</button>`;

export const today = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5); };
export const lawOf = n => DB.laws[(n - 1 + 366) % 366];

// The shelf. Dates decide what is being read now, so the shelf keeps itself right.
const SHELF = [
  ['The 50th Law', 'Robert Greene and 50 Cent', '#0c0c0d', '#d9b978', { from: '2026-12-23', to: '2027-01-05' }],
  ['The Way of the Superior Man', 'David Deida', '#7a5230', '#fff', { from: '2027-01-06', to: '2027-01-19' }],
  ['The Art of Seduction', 'Robert Greene', '#c9b8a4', '#111', { from: '2026-12-09', to: '2026-12-22' }],
  ['The Daily Laws', 'Robert Greene', '#f3f0e8', '#111', { note: 'The law every morning, and the Daily Compliment rotation.' }],
  ['Meditations', 'Marcus Aurelius', '#5c1f22', '#fff', { note: 'The morning meditation source.' }],
  ['Thus Spoke Zarathustra', 'Friedrich Nietzsche', '#2c3f3a', '#fff', { note: 'The bridge passage, studied December 24, 2026.' }],
  ['The Red Book', 'Carl Jung', '#a3161b', '#fff', { note: 'From the Bruce Wayne’s Library reel, added December 22, 2026.' }],
  ['The Book of Five Rings', 'Miyamoto Musashi', '#191a1f', '#fff', { note: 'From the Bruce Wayne’s Library reel.' }],
  ['The Prince', 'Niccolò Machiavelli', '#6b5a2a', '#fff', { note: 'From the Bruce Wayne’s Library reel.' }],
  ['The Anatomy of Melancholy', 'Robert Burton', '#37424f', '#fff', { note: 'From the Bruce Wayne’s Library reel.' }],
  ['The Histories', 'Herodotus', '#b9a27a', '#111', { note: 'From the Bruce Wayne’s Library reel.' }],
  ['The Charisma Myth', 'Olivia Fox Cabane', '#e4e6ea', '#111', { note: 'On the reads list since November 8, 2026.' }],
  ['Ultralearning', 'Scott Young', '#1f4e79', '#fff', { note: 'On the reads list since November 8, 2026.' }],
  ['How to Talk to Anyone', 'Leil Lowndes', '#8a8f98', '#111', { note: 'On the reads list since November 8, 2026.' }],
  ['The Pullen Laws', 'Paris Pullen and Agent Foxx', '#17233d', '#fff', { note: 'Ours.' }],
  ['Mastery', 'Robert Greene', '#1d2b45', '#fff'], ['The 48 Laws of Power', 'Robert Greene', '#8c1d1d', '#fff'], ['The Laws of Human Nature', 'Robert Greene', '#e9e5da', '#111'], ['The 33 Strategies of War', 'Robert Greene', '#54606b', '#fff']];
const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, day = s => new Date(s + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
const dated = SHELF.filter(b => b[4]?.from), nowBook = () => dated.find(b => b[4].from <= iso() && iso() <= b[4].to), nextBook = () => dated.filter(b => b[4].from > iso()).sort((a, b) => a[4].from < b[4].from ? -1 : 1)[0], doneBook = () => dated.filter(b => b[4].to < iso()).sort((a, b) => a[4].to < b[4].to ? 1 : -1)[0];
const BOOK = {"The 50th Law": ["50th", "#17130f", "#d9a441", "#d9a441"], "The Way of the Superior Man": ["superior", "#a8651f", "#1b0f05", "#e2b063"], "The Art of Seduction": ["seduction", "#231a5c", "#fff", "#e8202a"], "The Daily Laws": ["daily", "#0b0b9c", "#ffd84d", "#111"], "Meditations": ["meditations", "#c9cf9c", "#22240f", "#17170f"], "Thus Spoke Zarathustra": ["zara", "#0b0b0b", "#c9c9c9", "#2c2c2c"], "The Red Book": ["red", "#a3161b", "#f3dfb4", "#f3dfb4"], "The Book of Five Rings": ["rings", "#14110f", "#e6d23a", "#b3141a"], "The Prince": ["prince", "#2f5b33", "#f0ead6", "#1d3a20"], "The Anatomy of Melancholy": ["melancholy", "#8f929c", "#1a1a20", "#6b2a22"], "The Histories": ["histories", "#15100c", "#e98a3c", "#e98a3c"], "The Charisma Myth": ["charisma", "#f4f6f8", "#10151c", "#1c9ac4"], "Ultralearning": ["ultra", "#f3b61f", "#17130a", "#d8341f"], "How to Talk to Anyone": ["talk", "#fbdc1c", "#1382b8", "#cf2a27"], "Mastery": ["mastery", "#0d0d0d", "#c9b545", "#c9b545"], "The 48 Laws of Power": ["48", "#c4161c", "#e9c46a", "#1b2a86"], "The Laws of Human Nature": ["human", "#e0132f", "#fff", "#1f3f8c"], "The 33 Strategies of War": ["33", "#3a5355", "#f2efe8", "#d8232a"]};
// the real cover, or our own where the book is ours. The spines are set to match, since publishers do not release photographs of them.
const jacket = b => BOOK[b[0]] ? `<img class="jk" src="img/book/${BOOK[b[0]][0]}.webp" alt="${e(b[0])}, the cover">` : `<span class="jk own"><img src="img/me/mark.svg" alt=""><b>${e(b[0])}</b><small>${e(b[1])}</small></span>`;
const spine = b => { const [, bg, ink, band] = BOOK[b[0]] || [0, '#17233d', '#fff', '#b98d4c']; return `class="spine" style="--bg:${bg};--ink2:${ink};--band:${band}"><b>${e(b[0])}</b><small>${e(b[1].split(' and ')[0].split(' ').pop())}</small>`; };
const shelves = () => { const n = innerWidth < 760 ? 7 : 10, L = []; for (let i = 0; i < SHELF.length; i += n) L.push(SHELF.slice(i, i + n)); return L.map(r => `<div class="board">${r.map(b => `<button data-go="book:${e(b[0])}" aria-label="${e(b[0])}, ${e(b[1])}"><span ${spine(b)}</span></button>`).join('')}</div>`).join(''); };
const cover = (b, k, line) => b ? go('book:' + b[0], `${jacket(b)}<span><small>${k}</small><small>${line}</small></span>`) : '';
// Drake, every day. The songs come from the rooms of the house.
const SONGS = ['Views', 'Passionfruit', 'Champagne Poetry', 'Marvins Room', 'Furthest Thing', 'Jungle', 'Pound Cake', 'Weston Road Flows', 'Lord Knows', 'Trophies', 'Controlla', 'Over My Dead Body'];
const GUIDES = [['style', 'Dress', 'Lay out a look', 'img/look/navy.webp'], ['drinks', 'Pour', 'Cocktail guide', 'img/pour/0.webp'], ['food', 'Cook', 'Recipes', 'img/plate/1.webp'], ['films', 'Watch', 'Film and TV', 'img/me/boardroom.webp'], ['books', 'Read', 'The shelf', 'img/rooms/study-s.webp'], ['city', 'Go out', 'Charlotte', 'img/me/charlotte.webp'], ['training', 'Train', 'The gym', 'img/rooms/gym-s.webp'], ['gallery', 'Look', 'Art gallery', 'img/art/rooftop.webp'], ['listen', 'Listen', 'Records', 'img/rooms/musiclounge-s.webp'], ['concierge', 'Ask', 'The concierge', 'img/me/concierge.webp']];

export const CASES = {
  urw: { no: '001', name: 'UR Welcome', img: 'img/me/bottle.webp', status: 'Sealed', line: 'The fragrance. Everything we can say, and black bars over the rest.', go: 'urw' },
  hotel: { no: '002', name: 'The Compliment Hotel', img: 'img/me/lobby.webp', status: 'Open', line: 'Thirty floors in Uptown Charlotte, in the story. You are standing near the top of it.', go: 'case:hotel' },
  blueprint: { no: '003', name: 'The Blueprint', img: 'img/me/bespoke.webp', status: 'Open', line: 'How to dress, one suit at a time. Book 01 is the navy suit.', go: 'style' },
  laws: { no: '004', name: 'The Pullen Laws', img: 'img/me/boardroom.webp', status: 'Open daily', line: 'One law a day, all year. Read it before the phone gets the rest of your morning.', go: 'law' },
  afterhours: { no: '005', name: 'After Hours', img: 'img/rooms/gym-s.webp', status: 'Playable', line: 'Twelve levels in the ring downstairs.', go: 'game' },
  vault: { no: '006', name: 'The last file', img: 'img/rooms/closet-s.webp', status: 'Locked', line: 'Four digits, hidden around the house. Start by turning out the lights.', go: 'vaultdoor' },
};
export const caseList = () => Object.values(CASES);

const looks = ['black-white-black', 'brown-white-brown', 'grey-black-black', 'grey-black-open', 'grey-blue-black', 'grey-blue-blue', 'grey-blue-brown', 'grey-blue-open', 'grey-white-black', 'grey-white-blue', 'grey-white-brown', 'grey-white-open', 'navy-black-black', 'navy-black-open', 'navy-blue-black', 'navy-blue-brown', 'navy-white-black', 'navy-white-blue', 'navy-white-brown', 'navy-white-open', 'tan-white-blue'].map(x => x.split('-'));
const SW = { navy: '#1f2d4d', grey: '#6a6d72', black: '#141416', brown: '#46301f', tan: '#c9ae88', white: '#fbfbf9', blue: '#a9c3e4', open: '#fff' };
const TIE = { black: 'Black tie', blue: 'Navy tie', brown: 'Brown tie', open: 'Open collar' };
export function lookView([a, b, c]) {
  if (!looks.some(l => l[0] === a && l[1] === b)) b = looks.find(l => l[0] === a)[1];
  if (!looks.some(l => l.join() === [a, b, c].join())) c = looks.find(l => l[0] === a && l[1] === b)[2];
  const set = (k, vals, cur, nm) => `<fieldset><legend>${k}</legend><div class="sw">${vals.map(v => { const n = k === 'Suit' ? [v, b, c] : k === 'Shirt' ? [a, v, c] : [a, b, v]; return `<button data-look="${n}" aria-pressed="${v === cur}" aria-label="${nm(v)}"><i style="background:${k === 'Tie' && v === 'blue' ? SW.navy : SW[v]}"></i><span>${nm(v)}</span></button>`; }).join('')}</div></fieldset>`;
  const u = i => [...new Set(looks.filter(l => i === 0 || (l[0] === a && (i === 1 || l[1] === b))).map(l => l[i]))], cap = s => s[0].toUpperCase() + s.slice(1);
  const glove = a === 'brown' || c === 'brown' ? 'brown' : 'black';
  return `<div class="lookimg">${img(`img/look/${a}-${b}-${c}.webp`, `${cap(a)} three piece suit, ${b} shirt, ${TIE[c].toLowerCase()}`)}</div><div class="lookset">${set('Suit', u(0), a, cap)}${set('Shirt', u(1), b, cap)}${set('Tie', u(2), c, v => TIE[v])}<p class="rule">Gloves follow the shoes. With this one, wear ${glove}.</p></div>`;
}

const row = (p, im, t, s, cls = '') => go(p, `${im ? img(im, t) : ''}<span><b>${e(t)}</b>${s ? `<small>${e(s)}</small>` : ''}</span>`, 'row ' + cls);
// A missing address stays null until Paris gives it: never guess a profile link.
const SOCIAL = [['Instagram', 'instagram', 'https://www.instagram.com/parispullen'], ['Pinterest', 'pinterest', 'https://www.pinterest.com/byparispullen/'], ['Threads', 'threads', 'https://www.threads.net/@parispullen']].filter(s => s[2]);
const social = () => `<div class="social">${SOCIAL.map(([n, k, u]) => { const x = `<img src="img/logo/${k}.svg" alt=""><span><b>${n}</b><small>${u ? 'Follow Paris' : 'Link on its way'}</small></span>`; return u ? out(u, x, '') : `<div>${x}</div>`; }).join('')}</div>`;
const signin = id => `<div class="signin"><img src="img/logo/spotify.svg" alt="Spotify"><p>${window.EMBED ? 'Without a sign-in, Spotify plays short previews. Sign in, come back, and the player reloads. Still hearing previews? Play it in the Spotify app.' : 'Sign in to Spotify for full tracks. Records open in Spotify.'}</p><a class="btn" data-spot href="https://accounts.spotify.com/login?continue=${encodeURIComponent('https://open.spotify.com/' + (id || ''))}" target="_blank" rel="noopener">Sign in to Spotify</a></div>`;
const film = t => DB.films.find(f => f.title === t) || DB.films[0];

const PLATES = [['img/me/boardroom.webp'], ['img/me/rooftop.webp'], ['img/me/bespoke.webp'], ['img/me/hero.webp']];
let house = () => ({ found: 0, total: 0, digits: [null, null, null, null] }); export const tellHouse = f => { house = f; };
export const lookName = a => { const [s, h, t] = a.split(','), c = x => x[0].toUpperCase() + x.slice(1); return `${c(s)} suit, ${h} shirt, ${TIE[t].toLowerCase()}`; };
export const PAGES = {
  index: () => {
    const l = lawOf(today()), J = DB.journal;
    return { t: 'Everything in the house', wide: 1, h: `
      <section class="front">${go('law', `<small>Today’s Law, ${l.n} of 366</small><b>${e(l.law)}</b>`, 'lawcard')}${go('urw', `${img('img/me/bottle.webp', 'The UR Welcome bottle, gold cap and black quilted wrap')}<span><b>UR Welcome</b><small>The fragrance file</small></span>`, 'urwcard')}</section>
      <label class="find"><span>Search the house</span><input id="find" type="search" autocomplete="off" placeholder="Negroni, navy suit, Casino, rooftop"></label><div id="hits" aria-live="polite"></div>
      <h3>Guides</h3><div class="guides">${GUIDES.map(g => go(g[0], `${img(g[3], g[2])}<b>${g[1]}</b><small>${g[2]}</small>`)).join('')}</div>
      <h3>From the journal</h3><div class="stories">${J.slice(0, 7).map((j, i) => go('read:' + j.slug, `${img(j.img, j.alt)}<small>${e(j.cat)}</small><b>${e(j.title)}</b>`, i ? '' : 'lead')).join('')}</div>${go('journal', 'All ' + J.length + ' stories', 'btn')}
      <h3>Case files</h3><div class="cases">${caseList().map(c => go(c.go, `<i>${c.no}</i><span><b>${e(c.name)}</b><small>${e(c.line)}</small></span><em>${c.status}</em>`)).join('')}</div>
      <h3>Follow Paris</h3>${social()}` };
  },
  social: () => ({ t: 'Follow Paris', h: `${head('Follow Paris')}${social()}` }),
  law: n => {
    const t = today(), i = +n || t, l = lawOf(i);
    const [src] = PLATES[l.n % PLATES.length];
    return { t: 'Law ' + l.n, h: `<article class="law"><header class="plate">${img(src, '')}<p>${e(l.law)}</p></header><p class="no">Law ${l.n}</p><h2 tabindex="-1">${e(l.title)}</h2>${l.body.split(/\n\n+/).map(p => `<p>${e(p)}</p>`).join('')}<p class="filed">${e(l.theme)}. Filed under 006.</p></article>
      <nav class="pair">${i > 1 ? go('law:' + (l.n - 1), 'Yesterday’s') : ''}${i !== t ? go('law', 'Today’s') : ''}${l.book ? go('book:' + l.book, 'The book behind it') : ''}</nav>` };
  },
  journal: cat => {
    const J = DB.journal, cats = [...new Set(J.map(j => j.cat))], L = cat ? J.filter(j => j.cat === cat) : J;
    return { t: 'The journal', h: `${head('The journal', 'What Paris is reading, driving, watching and thinking about.')}<div class="chips" role="group" aria-label="Filter stories">${go('journal', 'All', cat ? '' : 'on')}${cats.map(c => go('journal:' + c, e(c), c === cat ? 'on' : '')).join('')}</div><div class="stories">${L.map((j, i) => go('read:' + j.slug, `${img(j.img, j.alt)}<small>${e(j.cat)}, ${e(j.read)}</small><b>${e(j.title)}</b>`, i ? '' : 'lead')).join('')}</div>` };
  },
  read: slug => {
    const J = DB.journal, i = J.findIndex(j => j.slug === slug), j = J[i], n = J[(i + 1) % J.length], a = { 'blueprint-book-01-navy-suit': 1, 'law-001-the-master-has-no-master': 1, 'the-one-call-druski-diary-of-a-ceo': 1 }[slug];
    return { t: j.title, h: `<article class="story"><p class="no">${e(j.cat)}, ${e(j.read)}</p><h2 tabindex="-1">${e(j.title)}</h2><p class="lede">${e(j.stand)}</p>${img(j.img, j.alt, 'hero')}${a ? `<div class="aud"><b>Listen instead</b><audio controls preload="none" src="audio/journal-${slug}.mp3"></audio></div>` : ''}<div class="body">${j.html}</div></article><h3>Next</h3>${row('read:' + n.slug, n.img, n.title, n.cat)}` };
  },
  films: () => { const card = f => go('film:' + f.title + '|' + f.year, `${f.img ? img(f.img, f.title) : `<span class="noimg bill"><b>${e(f.title)}</b><small>${e(f.dir || '')}</small></span>`}<b>${e(f.title)}</b><small>${e([f.year, f.dir].filter(Boolean).join(', '))}</small>`), by = k => DB.films.filter(f => f[k]).sort((a, b) => a[k] - b[k]);
    return { t: 'The film room', wide: 1, h: `${head('The film room', 'Thought provoking, men in suits, action with craft. Guy Ritchie first.')}<h3>Paris’s twelve</h3><div class="posters">${by('pick').map(card).join('')}</div><h3>Long form</h3><div class="posters">${by('long').map(card).join('')}</div><h3>Everything else worth your evening</h3><div class="posters">${DB.films.filter(f => !f.pick && !f.long).map(card).join('')}</div>` }; },
  film: k => {
    const [t, y] = k.split('|'), f = DB.films.find(x => x.title === t && (!y || x.year === y)) || film(t), q = encodeURIComponent(f.title + ' ' + f.year.slice(0, 4));
    return { t: f.title, h: `<article class="filmp">${f.img ? img(f.img, f.title) : `<span class="noimg bill"><b>${e(f.title)}</b><small>${e(f.dir || '')}</small></span>`}<div><h2 tabindex="-1">${e(f.title)}</h2><p class="no">${e([f.year, f.type, f.dir].filter(Boolean).join(', '))}</p><p>${e(f.sum)}</p>${f.note ? `<p>${e(f.note)}</p>` : ''}${f.imdb ? `<dl><div><dt>IMDb</dt><dd>${e(f.imdb)}</dd></div><div><dt>Rotten Tomatoes</dt><dd>${e(f.rt)}%</dd></div></dl>` : ''}<div class="acts">${f.long && f.added ? out('https://www.youtube.com/results?search_query=' + q, 'Watch on YouTube') : out('https://www.youtube.com/results?search_query=' + q + '+trailer', 'Watch the trailer') + out('https://www.amazon.com/s?i=instant-video&k=' + q, 'Find it on Prime Video', 'btn ghost')}</div></div></article>` };
  },
  books: () => { const n = nowBook(), x = nextBook(), d = doneBook(); return { t: 'The shelf', wide: 1, h: `${head('The shelf', SHELF.length + ' books. What Paris is reading, what comes next, and the ones that stay.')}<div class="reading">${n ? cover(n, 'Reading now', `Until ${day(n[4].to)}`) : ''}${cover(x, 'Next', x ? `Starts ${day(x[4].from)}` : '')}${cover(d, 'Just finished', d ? `Finished ${day(d[4].to)}` : '')}</div><h3>On the shelf</h3>${shelves()}<h3>Every cover</h3><div class="covers">${SHELF.map(b => go('book:' + b[0], jacket(b))).join('')}</div>` }; },
  book: t => {
    const b = SHELF.find(x => x[0] === t) || SHELF[0], L = b[0] === 'The Pullen Laws' ? [] : DB.laws.filter(l => l.book === b[0]), q = encodeURIComponent(b[0] + ' ' + b[1]), m = b[4], st = m?.from ? (b === nowBook() ? `Reading now, until ${day(m.to)}.` : m.from > iso() ? `Next, ${day(m.from)} to ${day(m.to)}.` : `Finished ${day(m.to)}.`) : m?.note || '';
    return { t: b[0], s: b[1], h: `<div class="bookp"><button class="b3" data-act="turn" aria-label="Turn the book"><span class="b3i">${jacket(b)}<span ${spine(b)}</span></span></button><div>${head(b[0], b[1])}${st ? `<p>${e(st)}</p>` : ''}<div class="acts">${b[0] === 'The Pullen Laws' ? go('law', 'Read today’s Law', 'btn') : out('https://www.audible.com/search?keywords=' + q, 'Listen on Audible')}</div></div></div>${L.length ? `<h3>${L.length === 1 ? 'The Law' : L.length + ' Laws'} written against it</h3><div class="lines">${L.slice(0, 40).map(l => go('law:' + l.n, `<i>${l.n}</i><b>${e(l.law)}</b>`)).join('')}</div>` : ''}` };
  },
  listen: () => ({ t: 'Now playing', h: `${head('The records', 'Drake, every day. Song of the Day, always.')}<div class="sotd"><small>Song of the Day</small><b>${e(SONGS[today() % SONGS.length])}</b><span>Drake</span>${out('https://open.spotify.com/search/' + encodeURIComponent('Drake ' + SONGS[today() % SONGS.length]), 'Play on Spotify')}</div>${signin()}<div class="records">${DB.music.map(m => go('album:' + m.id, `${img(m.img, m.title)}<b>${e(m.title)}</b><small>${m.id.startsWith('playlist') ? 'Playlist' : 'Album'}</small>`)).join('')}</div>` }),
  album: id => {
    const m = DB.music.find(x => x.id === id) || DB.music[0];
    return { t: m.title, h: `<div class="albump"><div class="disc">${img(m.img, m.title)}</div><h2 tabindex="-1">${e(m.title)}</h2>${window.EMBED ? `<iframe title="${e(m.title)} on Spotify" src="https://open.spotify.com/embed/${e(m.id)}" height="352" allow="autoplay; encrypted-media" loading="lazy"></iframe>` : ''}${signin(m.id)}<div class="acts">${out('https://open.spotify.com/' + m.id, 'Play on Spotify')}</div></div>` };
  },
  drinks: () => ({ t: 'The bar', cls: 'dark bar7', wide: 1, h: `<div class="menu7"><div class="pour7" aria-hidden="true">${DB.drinks.map((d, i) => `<img src="${d.img}" alt="" class="${i ? '' : 'on'}" loading="${i ? 'lazy' : 'eager'}">`).join('')}</div><div class="list7"><h2 tabindex="-1">What are you having?</h2>${DB.drinks.map((d, i) => go('drink:' + i, `<img src="${d.img}" alt="" loading="lazy"><b>${e(d.name)}</b><small>${e(d.glass)}</small>`, 'pick7" data-pour="' + i)).join('')}</div></div>` }),
  drink: i => { const n = +i || 0, d = DB.drinks[n], x = DB.drinks[(n + 1) % DB.drinks.length], to = s => e(s.replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2').replace(/\s*[–—]\s*/g, ', ')); return { t: d.name, s: d.glass, cls: 'dark bar7', wide: 1, h: `<div class="made7"><img src="${d.img}" alt="${e(d.name)}, ${e(d.glass.toLowerCase())}"><div><h2 tabindex="-1">${e(d.name)}</h2><p class="lede">${to(d.note)}</p><h3>You need</h3><ul>${d.ingredients.map(q => `<li>${to(q)}</li>`).join('')}</ul><h3>Make it</h3><ol>${d.steps.map(q => `<li>${to(q)}</li>`).join('')}</ol><div class="acts">${go('drinks', 'Back to the menu', 'btn')}${go('drink:' + (n + 1) % DB.drinks.length, 'Next, ' + e(x.name), 'btn ghost')}</div></div></div>` }; },
  food: i => {
    const F = DB.food; if (i === undefined || i === '') return { t: 'The kitchen', h: `${head('The kitchen', 'What Paris actually cooks on a weeknight.')}<div class="cards">${F.map((f, n) => go('food:' + n, `${img(f.img, f.name)}<b>${e(f.name)}</b><small>${e(f.time)}</small>`)).join('')}</div>` };
    const f = F[+i]; return { t: f.name, h: `${img(f.img, f.name, 'hero dish')}<h2 tabindex="-1">${e(f.name)}</h2><p class="no">${e(f.time)}</p><h3>You need</h3><ul class="cols">${f.ingredients.map(x => `<li>${e(x)}</li>`).join('')}</ul><div class="acts">${f.link ? out(f.link, 'Cook it with HelloFresh') : ''}${go('food', 'All recipes', 'btn ghost')}</div>` };
  },
  look: a => PAGES.style(a),
  style: a => ({ t: 'Lay out a look', h: `${head('Lay out a look', 'Pick the suit first. The shirt and tie answer to it.')}<div id="look">${lookView((a || 'navy,white,blue').split(','))}</div>${row('read:blueprint-book-01-navy-suit', 'img/story/blueprint-book-01-navy.webp', 'Blueprint Book 01: the navy suit', 'Read or listen')}` }),
  places: k => {
    const C = DB.city, a = C.find(c => c.id === k) || C[0];
    return { t: 'Charlotte', h: `${img('img/me/charlotte.webp', 'Uptown Charlotte at dusk', 'hero')}${head('Going out in Charlotte')}<div class="acts">${go('city:' + a.id, 'See it on the map', 'btn')}</div><div class="chips" role="group" aria-label="Neighborhood">${C.map(c => go('places:' + c.id, e(c.name.split(' / ')[0]), c === a ? 'on' : '')).join('')}</div><p class="lede">${e(a.blurb.replace(/\s*[—–]\s*/g, ', '))}</p><div class="venues">${a.venues.map(v => `<article><h3>${e(v.name)}</h3><p class="no">${e(v.cat)}${v.price ? ', ' + e(v.price) : ''}</p><p>${e(v.desc.replace(/\s*[—–]\s*/g, ', '))}</p>${out('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.mapq || v.name + ' Charlotte'), 'Directions', 'link')}</article>`).join('')}</div>` };
  },
  concierge: () => ({ t: 'The front desk', cls: 'desk', wide: 1, h: desk() }),
  briefcase: () => ({ t: 'Briefcase', cls: 'dark lining', wide: 1, h: briefcase(house()) }),
  works: () => ({ t: 'The gallery', wide: 1, h: `${head('The gallery', 'The walls change with every show.')}${DB.gallery.shows.map(s => `<h3>${e(s.name)}</h3><div class="cards">${s.works.map(w => `<figure>${w.kind === 'video' ? `<video src="${w.src}" poster="${w.poster}" controls muted loop playsinline preload="none"></video>` : img(w.src, w.title)}<figcaption>${e(w.title)}</figcaption></figure>`).join('')}</div>`).join('')}` }),
  training: () => ({ t: 'The gym', h: `${img('img/rooms/gym-s.webp', 'The penthouse gym with a ring, weights and city view', 'hero')}${head('The gym', 'Discipline creates freedom. It says so on the wall.')}${go('game', 'Fight a round of After Hours', 'btn')}<h3>For your head</h3>${DB.laws.filter(l => /body|train|gym|reps|drill/i.test(l.title + l.law)).slice(0, 6).map(l => row('law:' + l.n, '', l.law, 'Law ' + l.n)).join('')}<p class="quiet">Paris’s own weekly routine goes here once it is written down.</p>` }),
  candle: () => ({ t: 'The candle', h: `${img('img/story/room-living.webp', 'The living room by candlelight', 'hero')}${head('The candle', 'It burns all over this house. It is part of the UR Welcome world, and it is only an idea so far.')}<dl class="file"><div><dt>Scent</dt><dd>${bar('Scent', 'Not decided.')}</dd></div><div><dt>When</dt><dd>${bar('Date', 'No date. When there is one, it shows up here first.')}</dd></div></dl>${go('urw', 'Open the UR Welcome file', 'btn')}` }),
  urw: () => ({ t: 'UR Welcome', cls: 'urw', h: `<div class="bottle">${img('img/me/bottle.webp', 'UR Welcome, a slim glass bottle of pale gold oil with a tall gold cap and a black quilted wrap')}</div><p class="no">Case file 001</p><h2 tabindex="-1">UR Welcome</h2><p class="lede">A men’s fragrance oil by Paris Pullen. Made for the compliment you were going to get anyway.</p>
      <dl class="file"><div><dt>House</dt><dd>Paris Pullen, Charlotte</dd></div><div><dt>Form</dt><dd>Fragrance oil, gold cap, black quilted wrap</dd></div><div><dt>Notes</dt><dd>${bar('Notes', 'Still sealed.')}</dd></div><div><dt>Release</dt><dd>${bar('Release date', 'No date is set. That is the truth, not a tease.')}</dd></div><div><dt>Price</dt><dd>${bar('Price', 'Not announced.')}</dd></div></dl>
      <button class="btn" data-act="follow">Follow this file</button><p class="quiet" id="followed"></p><h3>Wear it with</h3>${row('album:playlist/6XS1tFYgCi82SrDtHFLUov', DB.music[1].img, 'UR WELCOME Vol.1', 'The playlist')}${row('candle', 'img/rooms/living-s.webp', 'The candle', 'Same world')}` }),
  cases: () => ({ t: 'Case files', h: `${head('Case files', 'Everything Paris is working on. Some of it is still sealed.')}<div class="cases">${caseList().map(c => go(c.go, `<i>${c.no}</i><span><b>${e(c.name)}</b><small>${e(c.line)}</small></span><em>${c.status}</em>`)).join('')}</div>` }),
  case: () => ({ t: 'The Compliment Hotel', h: `<p class="no">Case file 002</p>${img('img/me/lobby.webp', 'The lobby of the Compliment Hotel at night', 'hero')}${head('The Compliment Hotel', 'Thirty floors in Uptown Charlotte, in the story. Paris keeps the penthouse. Every room you have walked through is in this building.')}<dl class="file"><div><dt>Top floor</dt><dd>The Skyline Club</dd></div><div><dt>Residence</dt><dd>Levels 26 to 28</dd></div><div><dt>Next chapter</dt><dd>${bar('Next chapter', 'Not yet.')}</dd></div></dl>${go('@arrival', 'See it from the street', 'btn')} ${go('@rooftop', 'Go up to the roof', 'btn ghost')}` }),
  dossier: () => ({ t: 'The man', cls: 'man', wide: 1, h: `<header class="cover"><h2 tabindex="-1"><span>Paris</span><span>Pullen</span></h2>${img('img/me/pinstripe.webp', 'Paris Pullen in a navy pinstripe double-breasted suit, white shirt and gold tie')}<div class="facts"><p><b>1969</b>The Stingray, in dark navy</p><p><b>27</b>The floor Paris lives on</p></div></header><p class="lede">Charlotte. Lives at the top of the Compliment Hotel. Usually found at the desk, in the ring or two chairs from the speaker.</p><dl class="file"><div><dt>Seen in</dt><dd>Navy double-breasted suit, crisp white shirt, navy tie, black lace-ups</dd></div><div><dt>Signature</dt><dd>Black gloves, black Wayfarers</dd></div><div><dt>Never</dt><dd>A visible logo</dd></div><div><dt>Drives</dt><dd>1969 Stingray, dark navy</dd></div><div><dt>Weak spots</dt><dd>Tennis, film, a Drake song for every moment</dd></div><div><dt>Working on</dt><dd>${bar('Current work', 'Look in the vault.')}</dd></div></dl><h3>Follow Paris</h3>${social()}${row('style', 'img/me/pinstripe.webp', 'Dress like the file', 'Lay out a look')}${row('read:you-live-it-before-you-sell-it', 'img/me/boardroom.webp', 'You live it before you sell it', 'Read')}` }),
  note: a => { const [t, b, p, l] = JSON.parse(a); return { t, small: 1, h: `${head(t)}<p class="said">${e(b)}</p>${go(p, e(l), 'btn')}` }; },
  vault: () => ({ t: 'The last file', cls: 'dark', h: `<p class="no">Case file 006</p>${head('You found it.', 'Every page of this house is signed “Filed under 006”. This is the drawer they come from: all 366 Laws, before their day.')}<div class="months">${['The whole year'].map(() => '').join('')}${[...new Set(DB.laws.map(l => l.theme))].map(th => `<details><summary>${e(th)}</summary><div class="lines">${DB.laws.filter(l => l.theme === th).map(l => go('law:' + l.n, `<i>${l.n}</i><b>${e(l.law)}</b>`)).join('')}</div></details>`).join('')}</div>` }),
  play: a => { const [id, t] = a.split('|'); return { t: t || 'Now playing', cls: 'dark film', wide: 1, h: `${window.EMBED ? `<iframe class="vidp" title="${e(t)}" src="https://www.youtube-nocookie.com/embed/${e(id)}?autoplay=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>` : `<div class="vidp">${img('img/yt/' + id + '.webp', t)}</div>`}${head(t || '')}<div class="acts">${out('https://www.youtube.com/watch?v=' + id, 'Watch on YouTube')}</div>` }; },
};

export function search(q) {
  q = q.trim().toLowerCase(); if (q.length < 2) return '';
  const R = [], hit = (s, ...a) => { if (s.toLowerCase().includes(q)) R.push(a); };
  DB.journal.forEach(j => hit(j.title + j.cat, 'read:' + j.slug, j.img, j.title, 'Journal')); DB.films.forEach(f => hit(f.title, 'film:' + f.title + '|' + f.year, f.img, f.title, 'Film, ' + f.year));
  DB.drinks.forEach((d, i) => hit(d.name + d.ingredients, 'drink:' + i, d.img, d.name, 'Drink')); DB.food.forEach((d, i) => hit(d.name + d.ingredients, 'food:' + i, d.img, d.name, 'Recipe')); DB.music.forEach(m => hit(m.title, 'album:' + m.id, m.img, m.title, 'Record'));
  DB.city.forEach(c => c.venues.forEach(v => hit(v.name, 'city:v' + v.id, v.photo, v.name, 'Charlotte, ' + c.name.split(' / ')[0]))); GUIDES.forEach(g => hit(g[1] + ' ' + g[2] + ' suit navy', g[0], g[3], g[2], 'Guide')); DB.laws.forEach(l => hit(l.title + l.law, 'law:' + l.n, '', l.law, 'Law ' + l.n));
  return R.length ? R.slice(0, 24).map(r => row(...r)).join('') : '<p class="quiet">Nothing under that name. Try a drink, a film or a street.</p>';
}

// What the television shows: every row is [title, items], every item is {t, s, img, go | href}
const KIND = ['You make hard things look easy, and people notice. Your calm is contagious.', 'One honest compliment today. Pick a person and send it right now.', 'Gratitude travels. Tell someone exactly what they did that helped you.'];
export const channels = () => { const n = today(), L = lawOf(n), J = DB.journal[n % DB.journal.length], d = n % DB.drinks.length, f = n % DB.food.length, k = KIND[n % KIND.length]; return [
  ['Today', [
    { t: 'UR Welcome', s: 'The fragrance. Everything we can say, and black bars over the rest.', img: 'img/me/bottle-wide.webp', go: 'urw', tag: 'Sealed' },
    { t: L.law, s: 'Today’s Law, ' + n + ' of 366', img: 'img/me/boardroom.webp', go: 'law:' + n, tag: 'Today’s Law' },
    { t: 'Your compliment', s: k, img: 'img/me/lobby.webp', go: 'note:' + JSON.stringify(['Your compliment', k]), tag: 'Daily compliment' },
    { t: J.title, s: J.stand, img: J.img, go: 'read:' + J.slug, tag: 'Journal' },
    { t: 'Going out in Charlotte', s: 'Seven neighborhoods, and where to sit in each one.', img: 'img/me/charlotte.webp', go: 'city', tag: 'City guide' },
    { t: 'The gallery', s: DB.gallery.shows[0].line, img: 'img/art/001-ballroom.webp', go: 'gallery', tag: 'Now showing' },
    { t: 'Ask the concierge', s: 'Say who you are with and how late you want to go. You get a list for the night.', img: 'img/art/lobby.webp', go: 'concierge', tag: 'Front desk' },
    { t: DB.drinks[d].name, s: DB.drinks[d].note, img: DB.drinks[d].img, go: 'drink:' + d, tag: 'Tonight’s pour' },
    { t: DB.food[f].name, s: DB.food[f].time, img: DB.food[f].img, go: 'food:' + f, tag: 'Dinner' }]],
  ['Case files', caseList().map(c => ({ t: c.name, s: c.line, img: c.no === '001' ? 'img/me/bottle-wide.webp' : c.img, go: c.go, tag: c.status, no: c.no }))],
  ['Drops', [{ t: 'UR Welcome', s: 'The fragrance. No date yet, and this is where it will land first.', img: 'img/me/bottle-wide.webp', go: 'urw', tag: 'Sealed' }, { t: 'The candle', s: 'Part of the UR Welcome world. Still an idea.', img: 'img/rooms/living-s.webp', go: 'candle', tag: 'Idea' }, { t: 'Blueprint Book 01', s: 'The navy suit, start to finish. Read it or listen to it.', img: 'img/story/blueprint-book-01-navy.webp', go: 'read:blueprint-book-01-navy-suit', tag: 'Out now' }]],
  ['Apps', [['YouTube', 'https://www.youtube.com/', 'youtube'], ['Prime Video', 'https://www.amazon.com/gp/video/storefront', 'prime-video'], ['Netflix', 'https://www.netflix.com/', 'netflix'], ['Spotify', 'https://open.spotify.com/', 'spotify'], ['Audible', 'https://www.audible.com/', 'audible'], ['Max', 'https://www.hbomax.com/', 'max']].map(a => ({ t: a[0], s: 'Leaves the house and opens the app.', href: a[1], app: a[2], img: 'img/rooms/living-s.webp' }))],
  ['Follow Paris', SOCIAL.map(([t, k, u]) => ({ t, s: u ? 'Leaves the house and opens ' + t + '.' : 'Link on its way.', href: u, go: 'social', app: k, name: 1, img: 'img/me/pinstripe.webp' }))],
  ['On in the living room', DB.videos.map(v => ({ t: v.title, s: 'YouTube', img: v.img, go: 'play:' + v.id + '|' + v.title }))],
  ['Movies', DB.films.filter(f => f.img).sort((a, b) => (a.pick || 99) - (b.pick || 99)).slice(0, 24).map(f => ({ t: f.title, s: f.sum, img: f.img, go: 'film:' + f.title + '|' + f.year, poster: 1 }))],
  ['Records', DB.music.map(m => ({ t: m.title, s: 'Opens in Spotify', img: m.img, go: 'album:' + m.id, sq: 1 }))],
  ['The journal', DB.journal.slice(0, 14).map(j => ({ t: j.title, s: j.stand, img: j.img, go: 'read:' + j.slug }))],
  ['Pour and cook', [...DB.drinks.map((d, i) => ({ t: d.name, s: d.note, img: d.img, go: 'drink:' + i })), ...DB.food.slice(0, 8).map((d, i) => ({ t: d.name, s: d.time, img: d.img, go: 'food:' + i }))]],
]; };
