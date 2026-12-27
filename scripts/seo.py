#!/usr/bin/env python3
"""Final build step: make the built pages easy for search engines to read.

Runs on the deploy output only, after swap_home.py, so the source files and
the other builders stay as they are. Safe to run twice.

- Cloudflare serves /about for about.html and redirects the .html address, so
  canonicals, sitemap and links must use the short address. Pointing them at
  the redirecting one kept most of the site out of Google.
- Page titles, descriptions, share pictures and structured data.
- sitemap.xml (an index: pages here, Foxx Files from /foxx-files/sitemap.xml),
  llms.txt, and a real 404 page. Without 404.html, Cloudflare answers any
  unknown address with the home page.
"""
import html
import json
import re
from datetime import date
from pathlib import Path

SITE = 'https://parispullen.com'
ROOT = Path(__file__).resolve().parent.parent
PINTEREST_TAG = '<meta name="p:domain_verify" content="cdc9a8babcf2a0fc87a4a2545d57be25"/>'  # proves to Pinterest that byparispullen owns the site; keep it
INDEXNOW_KEY = 'b2f60c1c9a7e4d0f8d35a1e6c4720b9e'  # public by design, it only proves we own the site

# title, description. None keeps what the page has.
PAGES = {
    'index': ('Paris Pullen | American Gentleman, Charlotte NC', 'Walk through Paris Pullen\'s Charlotte penthouse. Menswear, the UR Welcome fragrance, films, music, cocktails, a city guide and the journal are all inside.'),
    'about': ('Who Is Paris Pullen? Charlotte Menswear and Brand Builder', 'Paris Pullen, also known as Agent Foxx, is a brand builder, creative director and host in Charlotte, North Carolina. The style, the work and the road here.'),
    'charlotte': ('Charlotte City Guide: 87 Places to Eat, Drink and Go Out', 'A gentleman\'s guide to Charlotte, NC by Paris Pullen. 87 restaurants, bars, cigar lounges, clubs and coffee counters across seven districts.'),
    'journal': ('The Journal | Menswear, Watches and Culture | Paris Pullen', 'Paris Pullen on menswear, watches, cars, film, music and Charlotte. Style and culture for the modern gentleman.'),
    'urwelcome': ('UR Welcome | Men\'s Fragrance Oil by Paris Pullen', 'UR Welcome is a men\'s fragrance oil by Paris Pullen. A hundred percent oil, mixed by hand in small batches. It warms over an hour and stays close.'),
    'bespoke': ('Foxx Bespoke | Suits and Menswear by Paris Pullen', 'How Paris Pullen builds a gentleman\'s wardrobe: suits, shirts, shoes and overcoats, and why each one earns its place.'),
    'ascent': ('The Ascent | How Paris Pullen Built It', None),
    'associates': ('The Associates | Paris Pullen', None),
    'systems': ('The Systems | A Gentleman\'s Kit | Paris Pullen', None),
    'network': ('The Foxx Network | Paris Pullen', None),
    'off-duty': ('Off Duty | Men\'s Casual Style | Paris Pullen', None),
    'oxknit': ('The Knit | Men\'s Polos and Cardigans | Paris Pullen', None),
    'casefiles': ('Case Files | Brand Development | Paris Pullen', None),
    'house': ('The Penthouse | Paris Pullen', None),
    'portfolio': ('Work | Menswear, Editorial and Events | Paris Pullen', None),
    'muse/index': None,
    'chat/index': ('OpenReply Setup: The Free ManyChat Alternative | Paris Pullen', None),
}
# Journal posts whose headline says nothing a person would type. The headline on the page stays.
POST_TITLES = {
    'journal-suit-system': 'How a Suit Should Fit: The Suit Is a System',
    'journal-blueprint-book-01-navy-suit': 'How to Wear a Navy Suit: Blueprint Book 01',
    'journal-the-one-call-druski-diary-of-a-ceo': 'Druski on The Diary of a CEO: The One Call',
}
# Pop-ups, previews and tools that open inside other pages. Fine to visit, no use as a search result.
HIDE = ['blueprint', 'blueprint-book-001', 'blueprint-book-001-reader', 'city-guide-popup', 'cocktail-menu', 'hellofresh-menu', 'review',
        'signature-gmail', 'signature-hello', 'style-artifacts', 'the-watch-list', 'wardrobe', 'wardrobe-arcade']

PARIS = {
    '@type': 'Person', '@id': f'{SITE}/#paris', 'name': 'Paris Pullen', 'alternateName': 'Agent Foxx', 'url': f'{SITE}/',
    'image': f'{SITE}/assets/img/paris-headshot.jpg', 'jobTitle': 'Brand Builder, Creative Director, Host',
    'description': 'Paris Pullen is a brand builder, creative director and host in Charlotte, North Carolina, writing about menswear, fragrance, brotherhood and business.',
    'address': {'@type': 'PostalAddress', 'addressLocality': 'Charlotte', 'addressRegion': 'NC', 'addressCountry': 'US'},
    'knowsAbout': ['Menswear', 'Tailored suits', 'Men\'s fragrance', 'Gentleman style', 'Brotherhood', 'Personal branding', 'Hospitality', 'Charlotte, North Carolina'],
    'sameAs': ['https://www.instagram.com/parispullen', 'https://www.pinterest.com/byparispullen/', 'https://www.tiktok.com/@parispullen',
               'https://www.youtube.com/@parispullen', 'https://www.linkedin.com/in/parispullen', 'https://parispullen.memberkey.site/'],
}
WEBSITE = {'@type': 'WebSite', '@id': f'{SITE}/#site', 'name': 'Paris Pullen', 'url': f'{SITE}/', 'publisher': {'@id': PARIS['@id']}}

esc = lambda s: html.escape(s, quote=True)
short = lambda name: '/' if name == 'index' else '/' + re.sub(r'/index$', '/', name)
pages = {p.stem for p in ROOT.glob('*.html')}


def clean(url_path):
    """about.html#x -> /about#x, only for pages that exist."""
    m = re.fullmatch(r'(?:https://parispullen\.com)?/?([a-z0-9-]+)\.html([?#].*)?', url_path)
    if not m or m[1] not in pages:
        return url_path
    lead = SITE if url_path.startswith('http') else ''
    return lead + short(m[1]) + (m[2] or '')


def meta(s, attr, key, value):
    tag = f'<meta {attr}="{key}" content="{esc(value)}">'
    s, n = re.subn(rf'<meta {attr}="{re.escape(key)}"[^>]*>', lambda _: tag, s, count=1)
    return s if n else s.replace('</title>', '</title>\n' + tag, 1)


def ld(s, data):
    s = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', '', s, flags=re.S)
    block = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    return s.replace('</head>', f'<script type="application/ld+json">{block}</script>\n</head>', 1)


raw = json.loads((ROOT / 'data/journal.json').read_text(encoding='utf-8'))
posts = {f"journal-{p['slug']}": p for p in (raw if isinstance(raw, list) else raw['posts'])}
listed = []

names = sorted(pages - {'404', 'classic'}) + ['muse/index', 'chat/index', 'gym/index']
for name in names:
    f = ROOT / f'{name}.html'
    s = f.read_text(encoding='utf-8')
    if '<title' not in s and name not in HIDE:
        continue  # Google's verification file
    url = SITE + short(name)
    s = re.sub(r'(<a\b[^>]*?\shref=")([^"]+\.html(?:[?#][^"]*)?)(")', lambda m: m[1] + clean(m[2]) + m[3], s)
    # the "Choose your way in" overlay is on every page and must not compete with the page's own headline
    s = re.sub(r'<h1 class="entry-title">(.*?)</h1>', r'<p class="entry-title">\1</p>', s, flags=re.S)

    if name in HIDE:
        if 'name="robots"' not in s:
            tag = '<meta name="robots" content="noindex,follow">'
            s = s.replace('</title>', '</title>' + tag, 1) if '</title>' in s else tag + '\n' + s
    elif not re.search(r'<meta name="robots"[^>]*noindex', s):
        title, desc = PAGES.get(name) or (None, None)
        post = posts.get(name)
        if post:
            desc = post.get('meta_description') or post['stand']
            title = POST_TITLES.get(name) or post['title'].replace(' — ', ', ')
            if len(title) <= 46:
                title += ' | Paris Pullen'
        title = title or html.unescape(re.search(r'<title>(.*?)</title>', s, re.S)[1]).replace(' — ', ' | ')
        desc = desc or html.unescape(re.search(r'<meta name="description" content="([^"]*)"', s)[1])
        s = re.sub(r'<title>.*?</title>', lambda _: f'<title>{esc(title)}</title>', s, count=1, flags=re.S)
        s = meta(s, 'name', 'description', desc)
        s = re.sub(r'<link rel="canonical"[^>]*>\n?', '', s).replace('</title>', f'</title>\n<link rel="canonical" href="{url}">', 1)
        for k, v in (('og:title', title), ('og:description', desc), ('og:url', url)):
            s = meta(s, 'property', k, v)
        s = meta(s, 'name', 'twitter:title', title)
        s = meta(s, 'name', 'twitter:description', desc)

        crumbs = [('Paris Pullen', f'{SITE}/')] + ([('The Journal', f'{SITE}/journal')] if post else []) + [(title.split(' | ')[0], url)]
        trail = {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': u} for i, (n, u) in enumerate(crumbs)]}
        if post:
            pic = f"{SITE}/assets/img/{post['hero']['img']}.{post['hero']['ext']}"
            s = re.sub(r'<meta property="og:image(?::\w+)?"[^>]*>\n?', '', s)
            s = meta(s, 'property', 'og:image', pic)
            s = meta(s, 'name', 'twitter:image', pic)
            art = {'@type': 'Article', 'headline': post['title'][:110], 'description': desc, 'image': [pic], 'mainEntityOfPage': url, 'articleSection': post['catlabel'],
                   'author': {'@id': PARIS['@id']}, 'publisher': {'@id': PARIS['@id']}}
            if post.get('date'):
                art['datePublished'] = post['date']
            if post.get('keywords'):
                art['keywords'] = ', '.join(post['keywords'])
            s = ld(s, {'@context': 'https://schema.org', '@graph': [art, PARIS, trail]})
        elif name == 'index':
            s = ld(s, {'@context': 'https://schema.org', '@graph': [WEBSITE, PARIS]})
            if 'p:domain_verify' not in s:
                s = s.replace('</head>', PINTEREST_TAG + '\n</head>', 1)
        elif name == 'about':
            s = ld(s, {'@context': 'https://schema.org', '@graph': [{'@type': 'ProfilePage', 'url': url, 'name': title, 'mainEntity': {'@id': PARIS['@id']}, 'isPartOf': WEBSITE}, PARIS, trail]})
        else:
            s = ld(s, {'@context': 'https://schema.org', '@graph': [{'@type': 'WebPage', 'url': url, 'name': title, 'description': desc, 'about': {'@id': PARIS['@id']}, 'isPartOf': WEBSITE}, PARIS, trail]})
        if post is None or post.get('status') != 'draft':
            listed.append((url, title, desc, (post or {}).get('date')))

    if name == 'index' and 'id="site-links"' not in s:
        # the house is drawn by script, so give readers that can't walk it plain links to every page
        links = [('/foxx-files/', 'Foxx Files, new every Sunday'), ('/journal', 'The Journal'), ('/about', 'About Paris Pullen'), ('/charlotte', 'Charlotte city guide'), ('/urwelcome', 'UR Welcome fragrance'),
                 ('/bespoke', 'Foxx Bespoke menswear'), ('/off-duty', 'Off Duty style'), ('/oxknit', 'The Knit'), ('/portfolio', 'Work'), ('/casefiles', 'Case Files')]
        nav = '<nav id="site-links" class="sr" aria-label="All pages">' + ''.join(f'<a href="{u}">{t}</a> ' for u, t in links) + '</nav>\n'
        s, n = re.subn(r'(<noscript>)', lambda m: nav + m[1], s, count=1)
        assert n, 'home page has no noscript block to anchor the page links'
    if name == 'journal' and 'href="/foxx-files/"' not in s:
        s, n = re.subn(r'(<h1 class="display display--h2">The Journal</h1>)', r'\1\n        <p><a class="link-under" href="/foxx-files/">New every Sunday: Foxx Files</a></p>', s, count=1)
        assert n, 'journal headline not found'
    f.write_text(s, encoding='utf-8')

x = lambda t: html.escape(t, quote=False)
urls = ''.join(f'  <url><loc>{x(u)}</loc>' + (f'<lastmod>{d}</lastmod>' if d and d <= date.today().isoformat() else '') + '</url>\n' for u, _, _, d in listed)
(ROOT / 'sitemap-pages.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '</urlset>\n', encoding='utf-8')
(ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    f'  <sitemap><loc>{SITE}/sitemap-pages.xml</loc></sitemap>\n  <sitemap><loc>{SITE}/foxx-files/sitemap.xml</loc></sitemap>\n</sitemapindex>\n', encoding='utf-8')

row = lambda i: f'- [{i[1]}]({i[0]}): {i[2]}\n'
(ROOT / 'llms.txt').write_text(
    '# Paris Pullen\n\n> ' + PARIS['description'] + ' Also known as Agent Foxx.\n\n'
    f'## Start here\n\n- [Foxx Files]({SITE}/foxx-files/): Weekly writing by Paris Pullen on style, brotherhood, mindset and business. Full list: {SITE}/foxx-files/llms.txt\n'
    + ''.join(row(i) for i in listed if '/journal-' not in i[0]) + '\n## The Journal\n\n' + ''.join(row(i) for i in listed if '/journal-' in i[0]), encoding='utf-8')
(ROOT / f'{INDEXNOW_KEY}.txt').write_text(INDEXNOW_KEY, encoding='utf-8')

(ROOT / '404.html').write_text('''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nothing here | Paris Pullen</title><meta name="robots" content="noindex">
<link rel="icon" type="image/png" href="/assets/img/pp-monogram-favicon.png"><style>
@font-face{font-family:Pf;src:url(/assets/foxx/playfair.woff2);font-weight:400 900;font-display:swap}@font-face{font-family:Mo;src:url(/assets/foxx/montserrat.woff2);font-weight:100 900;font-display:swap}
body{margin:0;min-height:100svh;display:grid;align-content:center;background:#0a0a0b;color:#f3f0ea;font:17px/1.55 Mo,system-ui,sans-serif}main{width:min(100% - 40px,560px);margin:0 auto;padding:40px 0}
h1{font:600 clamp(40px,11vw,64px)/1.02 Pf,Georgia,serif;margin:0 0 14px}p{margin:0 0 24px;color:#dbd5c9}a{display:flex;align-items:center;min-height:52px;border-top:1px solid #2b2b31;color:#e3cc96;font-weight:600;text-decoration:none}a:focus-visible{outline:2px solid #e3cc96;outline-offset:3px}
</style></head><body><main><h1>Wrong door.</h1><p>That page isn\u2019t here. These are.</p><a href="/">The penthouse</a><a href="/foxx-files/">Foxx Files</a><a href="/journal">The Journal</a><a href="/charlotte">Charlotte city guide</a><a href="/urwelcome">UR Welcome</a></main></body></html>
''', encoding='utf-8')
print(f'SEO: {len(listed)} pages in the sitemap, {len(HIDE)} pop-ups hidden from search')
