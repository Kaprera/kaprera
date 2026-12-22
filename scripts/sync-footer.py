#!/usr/bin/env python3
"""Copy the footer from index.html to every other page that has one.

    python3 scripts/sync-footer.py          write
    python3 scripts/sync-footer.py --check  only report pages that differ

Edit the footer in index.html, run this, then scripts/build-ar.py for /ar/.
Its styles are in /footer.css. The copies differ from the homepage in two ways:
in-page links point back to the homepage, and a page's link to itself is marked
aria-current.
"""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
FOOTER = re.compile(r'<footer\b.*?</footer>', re.S)
SKIP = {'index.html', 'ar/index.html'}

source = FOOTER.search((root / 'index.html').read_text(encoding='utf-8'))[0]
source = source.replace('href="#top"', 'href="/"').replace('href="#', 'href="/#')
pages = [*root.glob('*.html'), *root.glob('*/index.html'), *root.glob('cases/*/index.html')]
changed = []

for page in sorted(pages):
    name = page.relative_to(root).as_posix()
    html = page.read_text(encoding='utf-8')
    if name in SKIP or not FOOTER.search(html):
        continue
    url = '/' + name.removesuffix('index.html').removesuffix('.html')
    footer = source.replace(f'<a href="{url}"', f'<a href="{url}" aria-current="page"')
    new = FOOTER.sub(lambda m: footer, html, count=1)
    if new != html:
        changed.append(name)
        if '--check' not in sys.argv:
            page.write_text(new, encoding='utf-8')

print('differ:' if '--check' in sys.argv else 'updated:', changed or 'none')
sys.exit('--check' in sys.argv and bool(changed))
