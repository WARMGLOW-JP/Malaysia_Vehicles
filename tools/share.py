"""Share pages: one small static page per car (c/<id>.html) so that chat apps show the car's first photo and name
when its link is shared. Link-preview crawlers don't run JavaScript and never see the part after '#', so the
single-page index.html can't do this. People who open the page are sent straight to index.html#<id>.
Called by emit.py; can also be run on its own: python3 share.py"""
import hashlib, html, io, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
from common import *

SITE = 'https://warmglow-jp.github.io/Malaysia_Vehicles/'   # og:image must be an absolute URL
OUT = os.path.join(ROOT, 'c')
IMG = os.path.join(OUT, 'img')
# Same names as BRANDS in index.html; Porsche model names already start with "911"
BRANDS = {'FERRARI': 'Ferrari', 'LAMBO': 'Lamborghini', 'ROLLSROYCE': 'Rolls-Royce', 'PORSCHE': 'Porsche', 'BENTLEY': 'Bentley', 'MASERATI': 'Maserati', 'MCLAREN': 'McLaren'}

PAGE = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="WARMGLOW">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.ico">
<style>body{{background:#0f0a07}}a{{color:#f8b765}}</style>
<script>location.replace("../#{id}")</script>
</head>
<body><a href="../#{id}">{title}</a></body>
</html>
'''

def thumb_name(r):
    """Cornes originals are too big for some apps' previews and are served without an image type, so we host a small copy."""
    if r['src'] != 'cornes' or not r['imgs']: return None
    return r['id'] + '-' + hashlib.sha1(r['imgs'][0].encode()).hexdigest()[:8] + '.jpg'

def make_thumb(r):
    path = os.path.join(IMG, thumb_name(r))
    if os.path.exists(path): return None
    try:
        from PIL import Image
        with urllib.request.urlopen(r['imgs'][0], timeout=30) as res: im = Image.open(io.BytesIO(res.read())).convert('RGB')
        im.thumbnail((800, 800))
        im.save(path, quality=80, optimize=True)
    except Exception as e:
        return f"{r['id']}: {type(e).__name__} {e}"

def page(r):
    name = BRANDS[r['brand']] + ' ' + r['model']
    desc = ' · '.join(x for x in [r['reg'], f"{r['km']:,} km", r['ext'], 'Right-hand drive'] if x)
    t = thumb_name(r)
    img = SITE + 'c/img/' + t if t and os.path.exists(os.path.join(IMG, t)) else (r['imgs'] or [SITE + 'apple-touch-icon.png'])[0]
    return PAGE.format(id=r['id'], title=html.escape(name), desc=html.escape(desc), img=html.escape(img))

def build(cars):
    os.makedirs(IMG, exist_ok=True)
    with ThreadPoolExecutor(8) as ex: failed = [e for e in ex.map(make_thumb, [r for r in cars if thumb_name(r)]) if e]
    for r in cars:
        with open(os.path.join(OUT, r['id'] + '.html'), 'w', encoding='utf-8') as f: f.write(page(r))
    # drop pages and photos of cars that are gone (404.html sends old links to the gallery)
    pages = {r['id'] + '.html' for r in cars}; thumbs = {thumb_name(r) for r in cars}
    for folder, ext, keep in ((OUT, '.html', pages), (IMG, '.jpg', thumbs)):
        for f in os.listdir(folder):
            if f.endswith(ext) and f not in keep: os.remove(os.path.join(folder, f))
    print('share pages:', len(pages))
    if failed: print('note: no small preview photo for', len(failed), 'cars, original photo used:', *failed, sep='\n  ')

if __name__ == '__main__': build(load(os.path.join(DATA, 'data.json')))
