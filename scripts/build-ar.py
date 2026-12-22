#!/usr/bin/env python3
"""Regenerate /ar/index.html from index.html.

    python3 scripts/build-ar.py

Everything from the first <style> down is index.html with its data-ar strings
rendered in place and its asset paths made absolute. The <head> above that
(title, meta, Arabic schema) is written by hand in ar/index.html and kept.
"""
import html, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
en = (root / 'index.html').read_text(encoding='utf-8')
out = root / 'ar' / 'index.html'
head = out.read_text(encoding='utf-8').split('<style>', 1)[0]
page = '<style>' + en.split('<style>', 1)[1]


def swap(old, new, count=1):
    global page
    assert page.count(old) == count, f'{page.count(old)}x, expected {count}: {old}'
    page = page.replace(old, new)


# strings: text comes from data-ar, placeholders from data-ar-ph
def text(m):
    ar = re.search(r' data-ar="([^"]*)"', m[1])
    return m[1] + ar[1] + m[3] if ar else m[0]


page = re.sub(r'(<(\w+)(?=[^<>]*? data-en=")[^<>]*>)[^<>]*(</\2>)', text, page)
page = re.sub(r'placeholder="[^"]*"( data-en-ph="[^"]*" data-ar-ph=")([^"]*)"', r'placeholder="\2"\1\2"', page)

# the hero headline has a marked last word, so it is built the way the script does
title = re.search(r'<h1 id="heroTitle"[^>]*data-ar="([^"]*)"', page)[1]
first, last = title.rsplit(' ', 1)
page = re.sub(r'(<h1 id="heroTitle"[^>]*>).*?(</h1>)', rf'\1{first} <span class="cell">{last}</span>\2', page)

swap('Custom business systems built around how you work.</div>', 'أنظمة أعمال مخصّصة مبنية حول طريقة عملك.</div>')
swap('aria-label="our work"', 'aria-label="أعمالنا"')
swap('aria-label="Country code"', 'aria-label="رمز الدولة"', 2)
swap('theme-toggle nav-theme" type="button" role="switch" aria-checked="false" aria-label="dark mode"',
     'theme-toggle nav-theme" type="button" role="switch" aria-checked="false" aria-label="الوضع الداكن"')

# paths resolve from /ar/
page = re.sub(r'''(["'(]|, )(cases|branding)/''', r'\1/\2/', page)

# this page is always Arabic; its language switch goes to /
swap("const lang = localStorage.getItem('lang') || 'en';", "const lang = 'ar';")
swap("const PAGE_LANG = 'en';", "const PAGE_LANG = 'ar';")
swap("(localStorage.getItem('lang') || 'en')", "'ar'")
swap("langToggle.addEventListener('click', () => applyLang(currentLang === 'ar' ? 'en' : 'ar'));",
     "langToggle.addEventListener('click', () => { try { localStorage.setItem('lang','en'); } catch (e) {} location.href = '/'; });")

out.write_text(head + page, encoding='utf-8')
left = [html.unescape(t) for t in re.findall(r'<(?:h[1-4]|p|summary|label|button)\b[^>]*>([^<>{}]*[A-Za-z]{4}[^<>{}]*)<', page.split('<body>')[1].split('<script>')[0])]
print('written; Latin text left in place:', left)
