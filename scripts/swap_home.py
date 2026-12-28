#!/usr/bin/env python3
"""Last build step: put the walk-through penthouse on the home page.

index.html in the repo stays the source the other builders read their menu and
footer from. Only in the deployed output does penthouse/index.html take its
place, and the previous home page moves to /classic.html.

To put the old home page back, remove this step from deploy.yml and deploy.
"""
from pathlib import Path

old = Path('index.html').read_text(encoding='utf-8')
new = Path('penthouse/index.html').read_text(encoding='utf-8')
assert '<base href="/penthouse/">' in new and 'id="gate"' in old, 'home pages are not what this step expects'
canon = '<link rel="canonical" href="https://parispullen.com/">'
assert old.count(canon) == 1
Path('classic.html').write_text(old.replace(canon, '<meta name="robots" content="noindex">'), encoding='utf-8')
Path('index.html').write_text(new, encoding='utf-8')
print('Penthouse is the home page, previous home page kept at /classic.html')
