"""Rebuild price / listing history from the git history of data/cars.json (no extra storage needed:
every daily commit keeps a full snapshot, git compresses them to almost nothing).

  python3 tools/history.py                 → data/history.json  (one entry per car ever listed)
  python3 tools/history.py --csv           → also data/history.csv (one row per car per snapshot)
  python3 tools/history.py --since 2026-06-01

Each car: id, src, brand, model, family, reg, km, ext, store, url, first (first seen), last (last seen),
sold (True if not in the newest snapshot), prices [[date, total, incl], …] (only when the price changed).
Snapshot date = the update date written in the commit message ("Daily update YYYY-MM-DD"), else the commit date.
"""
import json, os, re, subprocess, sys, csv
from common import ROOT, DATA

def git(*a): return subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True, check=True).stdout

def snapshots(since=None):
    out = []
    for line in git('log', '--reverse', '--format=%H%x09%ad%x09%s', '--date=short', '--', 'data/cars.json').splitlines():
        h, d, s = line.split('\t', 2)
        m = re.search(r'Daily update (\d{4}-\d{2}-\d{2})', s)
        day = m.group(1) if m else d
        if since and day < since: continue
        try: cars = json.loads(git('show', f'{h}:data/cars.json'))
        except Exception: continue
        if out and out[-1][0] == day: out[-1] = (day, h, cars)   # same day twice → keep the later one
        else: out.append((day, h, cars))
    return out

def main():
    since = sys.argv[sys.argv.index('--since') + 1] if '--since' in sys.argv else None
    snaps = snapshots(since)
    hist, rows = {}, []
    for day, h, cars in snaps:
        for c in cars:
            e = hist.setdefault(c['id'], {'id': c['id'], 'src': c['src'], 'prices': []})
            for k in ('brand', 'model', 'family', 'reg', 'km', 'ext', 'url'): e[k] = c.get(k)
            e['store'] = (c.get('store') or {}).get('en')
            e['first'] = c.get('first') or e.get('first') or day
            e['last'] = day
            p = [day, c.get('total'), c.get('incl')]
            if not e['prices'] or e['prices'][-1][1:] != p[1:]: e['prices'].append(p)
            rows.append([day, c['id'], c['src'], c.get('brand'), c.get('model'), c.get('reg'), c.get('km'), c.get('total'), c.get('incl')])
    latest = snaps[-1][0] if snaps else None
    for e in hist.values(): e['sold'] = e['last'] != latest
    res = {'snapshots': [d for d, _, _ in snaps], 'cars': sorted(hist.values(), key=lambda e: (e['first'], e['id']))}
    with open(os.path.join(DATA, 'history.json'), 'w', encoding='utf-8') as f: json.dump(res, f, ensure_ascii=False, indent=0)
    if '--csv' in sys.argv:
        with open(os.path.join(DATA, 'history.csv'), 'w', encoding='utf-8', newline='') as f:
            w = csv.writer(f); w.writerow(['date', 'id', 'src', 'brand', 'model', 'reg', 'km', 'total', 'incl']); w.writerows(rows)
    sold = sum(e['sold'] for e in hist.values()); chg = sum(len(e['prices']) > 1 for e in hist.values())
    print(f'{len(snaps)} snapshots {res["snapshots"][0] if snaps else "-"}..{latest}: {len(hist)} cars ({sold} sold), {chg} with price changes')

if __name__ == '__main__': main()
