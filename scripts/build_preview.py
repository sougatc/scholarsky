"""Assemble a standalone preview in preview/ from src/, fonts/, brand/ and data/.
Run from the repository root, then serve the root:  python3 -m http.server 8000  and open /preview/"""
import os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = os.path.join(ROOT, 'preview')
os.makedirs(os.path.join(P, 'fonts'), exist_ok=True)
for f in os.listdir(os.path.join(ROOT, 'fonts')):
    if f.endswith('.woff'): shutil.copy(os.path.join(ROOT, 'fonts', f), os.path.join(P, 'fonts', f))
css = open(os.path.join(ROOT, 'fonts', 'site-fonts.src.css')).read().replace("url('/fonts/", "url('")
open(os.path.join(P, 'fonts', 'site-fonts.css'), 'w').write(css)
for f in ('atlas.css', 'atlas.js', 'search.js'): shutil.copy(os.path.join(ROOT, 'src', f), os.path.join(P, f))
markup = open(os.path.join(ROOT, 'src', 'atlas.markup.html')).read()
html = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>ScholarSky: a global atlas for the humanities and social sciences</title>
<link rel="stylesheet" href="fonts/site-fonts.css"><link rel="stylesheet" href="atlas.css">
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}}}</script>
</head><body>
<div id="atlas-root" data-base="../data/" data-brand="../brand/">
{markup}
</div>
<script type="module" src="atlas.js"></script>
</body></html>
"""
open(os.path.join(P, 'index.html'), 'w').write(html)
print('preview/index.html ready: serve the repository root and open /preview/')
