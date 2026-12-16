import json, os
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
DATA = os.path.join(ROOT, 'data')
SCRAPE = os.path.join(DATA, 'scrape')
STATE = os.path.join(DATA, 'cars.json')      # current processed listing (one car per line)
INDEX = os.path.join(ROOT, 'index.html')
NEW_DAYS = 1                                   # NEW badge + top of 推荐排序: first seen today or yesterday
BOOST_DAYS = 7                                 # after that a fading boost in 推荐排序 until day 7

def today():
    """Update date (Malaysia time). Override with WG_DATE=YYYY-MM-DD."""
    import datetime
    v = os.environ.get('WG_DATE')
    if v: return datetime.date.fromisoformat(v)
    return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).date()

def days_since(first, ref=None):
    import datetime
    if not first: return 999
    return ((ref or today()) - datetime.date.fromisoformat(first)).days

CN_IMG = "https://static-cornes.s3.amazonaws.com/tzy0td2h07pi/public/web/master/"

def load(path, default=None):
    if not os.path.exists(path): return default
    with open(path, encoding='utf-8') as f: return json.load(f)

def save_state(cars):
    os.makedirs(DATA, exist_ok=True)
    with open(STATE, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(c, ensure_ascii=False, separators=(',', ':')) for c in cars) + '\n]\n')

def save(path, obj):
    with open(path, 'w', encoding='utf-8') as f: json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


GOO_IMG = 'https://picture1.goo-net.com/'
def goo_img_dec(e):
    """dir:prefix:items;…  item = suffix or a~b (zero-padded numeric run) – see WG.gooImgEnc in tools/scrape/goonet.js"""
    out = []
    for g in (e or '').split(';'):
        if not g: continue
        d, p, items = g.split(':', 2)
        for it in items.split(','):
            if '~' in it:
                a, b = it.split('~'); out += [f'{GOO_IMG}{d}/J/{p}{str(n).zfill(len(a))}.jpg' for n in range(int(a), int(b) + 1)]
            else: out.append(f'{GOO_IMG}{d}/J/{p}{it}.jpg')
    return out
def goo_img_enc(imgs):
    import re
    groups = []
    for u in imgs:
        m = re.match(r'https://picture1\.goo-net\.com/(.+)/J/([^/]+)\.jpg$', u)
        if not m: continue
        if groups and groups[-1][0] == m.group(1): groups[-1][1].append(m.group(2))
        else: groups.append((m.group(1), [m.group(2)]))
    res = []
    for d, fs in groups:
        p = os.path.commonprefix(fs) if len(fs) > 1 else ''
        p = re.sub(r'\d+$', '', p) if len(fs) > 1 else ''
        sf = [f[len(p):] for f in fs]; out = []; i = 0
        while i < len(sf):
            j = i
            while j + 1 < len(sf) and sf[j + 1].isdigit() and sf[j].isdigit() and len(sf[j + 1]) == len(sf[i]) and int(sf[j + 1]) == int(sf[j]) + 1: j += 1
            out.append(sf[i] + '~' + sf[j] if j > i + 1 else (sf[i] + ',' + sf[j] if j > i else sf[i])); i = j + 1
        res.append(d + ':' + p + ':' + ','.join(out))
    return ';'.join(res)
