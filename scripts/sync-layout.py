#!/usr/bin/env python3
"""Copy the header and footer from index.html to every other page.

    python3 scripts/sync-layout.py          write
    python3 scripts/sync-layout.py --check  only report pages that differ

Edit them in index.html, run this, then scripts/build-ar.py for /ar/. Their
styles are in /header.css and /footer.css. The copies differ from the homepage
in two ways: in-page links point back to the homepage, and the link to the page
itself (or to Case Studies, on a case study) is marked aria-current.
"""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
PARTS = [re.compile(r'<header class="nav".*?</header>', re.S), re.compile(r'<footer\b.*?</footer>', re.S)]
# the homepages, and the two pages that are not part of the site proper
SKIP = {'index.html', 'ar/index.html', 'forms.html', 'maintenance.html'}

home = (root / 'index.html').read_text(encoding='utf-8')
sources = [p.search(home)[0].replace('href="#top"', 'href="/"').replace('href="#', 'href="/#') for p in PARTS]
pages = [*root.glob('*.html'), *root.glob('*/index.html'), *root.glob('cases/*/index.html')]
changed = []

for page in sorted(pages):
    name = page.relative_to(root).as_posix()
    if name in SKIP:
        continue
    html = new = page.read_text(encoding='utf-8')
    url = '/' + name.removesuffix('index.html').removesuffix('.html')
    for part, source in zip(PARTS, sources):
        copy = source.replace(f'<a href="{url}"', f'<a href="{url}" aria-current="page"')
        if name.startswith('cases/'):
            copy = copy.replace('<a href="/work/" class="link"', '<a href="/work/" aria-current="true" class="link"')
        new, n = part.subn(lambda m: copy, new, count=1)
        if not n:
            sys.exit(f'{name}: no {part.pattern[:7]}> to replace')
    if new != html:
        changed.append(name)
        if '--check' not in sys.argv:
            page.write_text(new, encoding='utf-8')

print('differ:' if '--check' in sys.argv else 'updated:', changed or 'none')
sys.exit('--check' in sys.argv and bool(changed))
