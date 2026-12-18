"""Copy ScholarSky into the curios-stuff.org Astro site (src/tools/scholarsky/ and public/data/scholarsky/).
Usage:  SITE=/path/to/curious-stuff.org python3 scripts/port_to_site.py
three.js is imported from the site's vendored copy, so the live page loads no third-party script."""
import os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = os.environ['SITE']
T = os.path.join(S, 'src/tools/scholarsky'); D = os.path.join(S, 'public/data/scholarsky')
os.makedirs(T, exist_ok=True); os.makedirs(D, exist_ok=True)
js = open(os.path.join(ROOT, 'src/atlas.js')).read()
js = js.replace("import * as THREE from 'three';", "import * as THREE from './vendor/three.module.min.js';")
js = js.replace("import { OrbitControls } from 'three/addons/controls/OrbitControls.js';", "import { OrbitControls } from './vendor/OrbitControls.js';")
assert "'three'" not in js and 'three/addons' not in js
open(os.path.join(T, 'atlas.js'), 'w').write('// ScholarSky. Source of truth: github.com/sougatc/scholarsky (src/atlas.js); copied by scripts/port_to_site.py.\n' + js)
for f in ('atlas.css', 'atlas.markup.html', 'search.js'): shutil.copy(os.path.join(ROOT, 'src', f), os.path.join(T, f))
for f in ('map.json', 'deep.json', 'cuts.json', 'search-core.json', 'search-people.json'): shutil.copy(os.path.join(ROOT, 'data', f), os.path.join(D, f))
# Optional: Scilit page ids for the "Check in Scilit" links (pipeline/build_scilit.py). Without it, no link shows.
if os.path.exists(os.path.join(ROOT, 'data', 'scilit-links.json')): shutil.copy(os.path.join(ROOT, 'data', 'scilit-links.json'), os.path.join(D, 'scilit-links.json'))
# Optional: open extras for cards (pipeline/build_extras.py). Not CC0; without it, no extras show.
if os.path.exists(os.path.join(ROOT, 'data', 'extras.json')): shutil.copy(os.path.join(ROOT, 'data', 'extras.json'), os.path.join(D, 'extras.json'))
api = os.path.join(ROOT, 'api', 'dist', 'v1')
if os.path.isdir(api):
    dst = os.path.join(D, 'api', 'v1')
    if os.path.exists(dst): shutil.rmtree(dst)
    shutil.copytree(api, dst)
print('ported to', S)
