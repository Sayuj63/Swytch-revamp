#!/usr/bin/env python3
"""Inline the homepage design-system sources into index.html between markers.

  hx   = header, menu, hero        (assets/hero/hero.{html,css,js})
  home = every section after it    (assets/home/home.{html,css,js})

Usage: python3 scripts/build-home.py [index.html]   — re-runnable.
Run scripts/inline-loader.py afterwards if the loader changed.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
p = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'index.html')
h = p.read_text()

def block(a, b, body):
    global h
    pat = re.compile(re.escape(a) + r'.*?' + re.escape(b), re.S)
    if not pat.search(h):
        sys.exit(f'missing markers {a} … {b} in {p}')
    h = pat.sub(lambda m: a + '\n' + body + '\n' + b, h, count=1)

for key, folder in (('hx', 'hero'), ('home', 'home')):
    base = ROOT / 'assets' / folder / folder
    block(f'<!--{key}:html-->', f'<!--/{key}:html-->', base.with_suffix('.html').read_text().strip())
    block(f'/*{key}:css*/', f'/*/{key}:css*/', base.with_suffix('.css').read_text().strip())
    block(f'<!--{key}:js-->', f'<!--/{key}:js-->', '<script>\n' + base.with_suffix('.js').read_text().strip() + '\n</script>')
p.write_text(h)
print('built ->', p)
