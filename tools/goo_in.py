"""Turn the browser's Goo-net output into data/scrape/goo_list.json + goo_detail.json for build.py.
Input (data/scrape/): goo_diff.txt   = WG.gooDiffTsv(await WG.gooDiff())   S/P/F lines (prices in 万円)
                      goo_detail*.txt = WG.dumpGooDetailTsv(ids)            one line per car
The list = Goo-net cars already on the site (from data/cars.json) minus sold, with new prices, plus today's fresh candidates."""
import glob, json, os
from common import *

BR = {'FERRARI': 'FE', 'LAMBO': 'LG', 'ROLLSROYCE': 'RR', 'PORSCHE': 'PO', 'BENTLEY': 'BE', 'MASERATI': 'MS', 'MCLAREN': 'ML'}
yen = lambda v: round(float(v or 0) * 10000)
def split_gid(g):
    d, i = g[1:].split('-', 1); return d, i

state = load(os.path.join(DATA, 'cars.json'))
sold, price, fresh = set(), {}, []
for line in open(os.path.join(SCRAPE, 'goo_diff.txt'), encoding='utf-8'):
    f = line.rstrip('\n').split('\t')
    if f[0] == 'S': sold.add(f[1])
    elif f[0] == 'P': price[f[1]] = (yen(f[2]), yen(f[3]))
    elif f[0] == 'F':
        d, i = split_gid(f[1])
        fresh.append({'id': i, 'b': f[2], 'href': f'/usedcar/spread/goo/{d}/{i}.html', 'body': yen(f[3]), 'total': yen(f[4]),
                      'year': int(f[5]), 'km': int(f[6]), 'title': f[7] if len(f) > 7 else ''})
L = []
for c in state:
    if c['src'] != 'goonet' or c['id'] in sold: continue
    d, i = split_gid(c['id']); body, total = price.get(c['id'], (c['incl'], c['total']))
    L.append({'id': i, 'b': BR[c['brand']], 'href': f'/usedcar/spread/goo/{d}/{i}.html', 'body': body, 'total': total, 'year': c['year'], 'km': c['km'], 'title': ''})
L += fresh
save(os.path.join(SCRAPE, 'goo_list.json'), L)

DP = os.path.join(SCRAPE, 'goo_detail.json'); det = load(DP, {})
K = ['slug', 'year', 'insp', 'km', 'color', 'handle', 'vin', 'tm', 'cc', 'shop', 'addr']
for p in sorted(glob.glob(os.path.join(SCRAPE, 'goo_detail*.txt'))):
    for line in open(p, encoding='utf-8'):
        f = line.rstrip('\n').split('\t')
        if len(f) < 2: continue
        d, i = split_gid(f[0])
        if f[1] == 'GONE': det[i] = {'gone': True}; continue
        x = dict(zip(K, f[1:12])); x['id'] = i
        x['imgs'] = [f'https://picture1.goo-net.com/{g.split(":")[0]}/J/{n}.jpg' for g in (f[12].split(';') if len(f) > 12 and f[12] else []) for n in g.split(':')[1].split(',')]
        det[i] = x
save(DP, det)
print('goo list', len(L), '(on site', len(L) - len(fresh), '| fresh', len(fresh), '| sold', len(sold), '| price', len(price), ') | details', len(det))
