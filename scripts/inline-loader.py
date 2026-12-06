#!/usr/bin/env python3
"""Inline the Swytch loader, self-hosted fonts and font tokens into HTML pages.

Usage: python3 scripts/inline-loader.py index.html [more.html ...]
Re-runnable: everything lives between <!--swl:head-->/<!--swl:body--> markers.
Edit the sources in assets/loader/ and fonts/fonts.css, then re-run.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
LD = ROOT / 'assets' / 'loader'

def mini_css(s):
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    s = re.sub(r'\s+', ' ', s)
    return re.sub(r'\s*([{};:,>])\s*', r'\1', s).strip()

def mini_js(s):
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    s = re.sub(r'(?m)^\s*//.*$', '', s)
    return '\n'.join(l.strip() for l in s.splitlines() if l.strip())

TOKENS = (":root{--f-display:'Bricolage Grotesque',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;"
          "--f-body:'Geist',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif}")

head = '\n'.join([
    '<!--swl:head-->',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="preload" href="/fonts/bricolage-grotesque-var-latin.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="preload" href="/fonts/geist-var-latin.woff2" as="font" type="font/woff2" crossorigin>',
    '<style id="swl-css">' + mini_css((ROOT / 'fonts' / 'fonts.css').read_text()) + TOKENS
        + mini_css((LD / 'loader.css').read_text()) + '</style>',
    '<script>' + mini_js((LD / 'loader-head.js').read_text()) + '</script>',
    '<!--/swl:head-->',
])
body = '\n'.join([
    '<!--swl:body-->',
    (LD / 'loader.html').read_text().strip(),
    '<script>' + mini_js((LD / 'loader.js').read_text()) + '</script>',
    '<!--/swl:body-->',
])

for f in sys.argv[1:]:
    p = pathlib.Path(f); h = p.read_text()
    h = re.sub(r'<!--swl:head-->.*?<!--/swl:head-->\n?', '', h, flags=re.S)
    h = re.sub(r'<!--swl:body-->.*?<!--/swl:body-->\n?', '', h, flags=re.S)
    h = re.sub(r'(<meta name="viewport"[^>]*>\n?)', lambda m: m.group(1) + head + '\n', h, count=1)
    h = re.sub(r'(<body[^>]*>\n?)', lambda m: m.group(1) + body + '\n', h, count=1)
    p.write_text(h)
    print('inlined ->', f)
