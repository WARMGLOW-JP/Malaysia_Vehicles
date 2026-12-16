/* WARMGLOW — Goo-net scraper. Paste into the browser console (or javascript_tool) on any
   https://www.goo-net.com page. Same rules as the Carsensor script: random 3–7 s between requests,
   stops by itself on HTTP 403/429 or a captcha page. Goo-net pages are EUC-JP; decoded here.

   Daily (incremental):
     await WG.gooListAll()           // ~11 list pages (RHD, 2022+, 7 brands, Porsche 911 only) → WG.goo
     WG.dumpGooList()                // JSON for data/scrape/goo_list.json
     await WG.gooDetails(['7000…'])  // only the ids printed by `python3 build.py todo` (goonet_detail)
     WG.dumpGooDetail()              // JSON for data/scrape/goo_detail.json
   Progress: WG.status.  Hidden tab? run WG.fastTimers() first.
*/
window.WG = window.WG || {};
(function (WG) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const jitter = (a, b) => a + Math.random() * (b - a);
  WG.fastTimers = WG.fastTimers || (() => {
    if (window.__wgT) return 'already on';
    const w = new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)'])));
    const cb = {}; let n = 0; w.onmessage = e => { const f = cb[e.data]; delete cb[e.data]; f && f(); };
    const orig = window.setTimeout; window.__wgT = { w, orig };
    window.setTimeout = function (f, ms, ...a) {
      if (typeof f !== 'function' || !(ms >= 700 && ms <= 8000)) return orig.apply(window, arguments);
      const id = ++n; cb[id] = () => f(...a); w.postMessage({ id, ms }); return 1e9 + id;
    };
    return 'on';
  });
  WG.DELAY = WG.DELAY || [3000, 7000];
  // brand code → [url slug, maker_cd, car_cd (Porsche: 911 only)]
  WG.GOO = { FE: ['FERRARI', '3010'], LG: ['LAMBORGHINI', '3030'], RR: ['ROLLS-ROYCE', '2520'], BE: ['BENTLEY', '2525'],
             MS: ['MASERATI', '3015'], ML: ['MCLAREN', '2568'], PO: ['PORSCHE', '2045', '20451501'] };
  const zen = s => (s || '').replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/　/g, ' ').replace(/\s+/g, ' ').trim();
  const man = s => { const m = (s || '').replace(/,/g, '').match(/([\d.]+)\s*万円/); return m ? Math.round(parseFloat(m[1]) * 10000) : 0; };

  async function get(url, body) {
    const r = await fetch(url, body ? { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body } : { credentials: 'include' });
    if (r.status === 403 || r.status === 429) throw new Error('STOP HTTP ' + r.status);
    if (r.status === 404 || r.status === 410) return null;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = await r.arrayBuffer(); const ct = r.headers.get('content-type') || '';
    const t = new TextDecoder(/utf-8/i.test(ct) ? 'utf-8' : 'euc-jp').decode(buf);
    if (/captcha|recaptcha|ロボットではありません|アクセスが集中/i.test(t) && !/search-card|車台番号/.test(t)) throw new Error('STOP captcha');
    return t;
  }

  WG.parseGooList = (doc, b) => [...doc.querySelectorAll('.search-card')].map(c => {
    const a = c.querySelector('a.search-card__title-link[href*="/usedcar/spread/goo/"]'); if (!a) return null;
    const href = a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '').split('#')[0];
    const m = href.match(/\/(\d{10,})\.html/); if (!m) return null;
    const t = c.textContent.replace(/\s+/g, ' ');
    const body = man((t.match(/車両本体価格[^0-9応]*([\d.,]+万円)/) || [])[1]);
    const total = man((t.match(/支払総額[^0-9応]*([\d.,]+万円)/) || [])[1]);
    const year = +((t.match(/年式\s*(\d{4})/) || [])[1] || 0);
    const kmS = (t.match(/走行距離\s*([\d.,]+万?km)/) || [])[1] || '';
    const km = /万/.test(kmS) ? Math.round(parseFloat(kmS) * 10000) : +kmS.replace(/\D/g, '') || 0;
    const addr = ((c.querySelector('.search-card__dealer-address') || {}).textContent || '').replace(/\s+/g, '').replace(/^.*?住所[：:]/, '');
    return { id: m[1], b, href, body, total, year, km, title: zen(a.textContent).slice(0, 90), pref: (addr.match(/^(.+?[都道府県])/) || [])[1] || '' };
  }).filter(Boolean);

  WG.gooListAll = async (brands = Object.keys(WG.GOO)) => {
    WG.goo = []; WG.status = { phase: 'goo-list', pages: 0, err: [] };
    const seen = new Set();
    try {
      for (const b of brands) {
        const [slug, mc, cc] = WG.GOO[b];
        for (let off = 0; off < 2000; off += 50) {
          const body = `maker_cd=${mc}${cc ? '&car_cd=' + cc : ''}&car_price=1&total_payment=1&nen1=2022&baitai=goo&search_type=car_search&page=${off / 50 + 1}&disp_mode=detail_list&offset=${off}&limit=50&search_flg=1&handle_position=right`;
          const html = await get(`/usedcar/brand-${slug}/list/`, body);
          WG.status.pages++;
          if (!html) break;
          const rows = WG.parseGooList(new DOMParser().parseFromString(html, 'text/html'), b);
          const fresh = rows.filter(r => !seen.has(r.id)); fresh.forEach(r => { seen.add(r.id); WG.goo.push(r); });
          await sleep(jitter(...WG.DELAY));
          if (rows.length < 50 || !fresh.length) break;
        }
      }
    } catch (e) { WG.status.err.push(String(e)); if (String(e).includes('STOP')) WG.status.stopped = String(e); }
    WG.status.finished = true;
    try { localStorage.setItem('WG_goo', JSON.stringify(WG.goo)); } catch (e) {}
    return { cars: WG.goo.length, pages: WG.status.pages, stopped: WG.status.stopped || null };
  };

  WG.parseGooDetail = (html, id, href) => {
    const d = new DOMParser().parseFromString(html, 'text/html');
    const th = {};
    d.querySelectorAll('th').forEach(t => { const n = t.nextElementSibling; const k = t.textContent.replace(/\s+/g, ''); if (n && k && !(k in th)) th[k] = n.textContent.replace(/\s+/g, ' ').trim(); });
    const car = [...d.querySelectorAll('a[href*="/car-"]')].map(a => (a.getAttribute('href').match(/\/brand-([^/]+)\/car-([^/]+)\//) || [])).find(m => m[2]);
    const h1 = zen((d.querySelector('h1') || {}).textContent || '').replace(/（[^）]*[都道府県]）の中古車販売情報$/, '');
    const shopEl = d.querySelector('.gn-detail-shop__name');
    const imgs = [...new Set([...html.matchAll(/https?:\/\/picture\d*\.goo-net\.com\/[^"'\s)]+?\/J\/[^"'\s)]+?\.jpg/gi)].map(m => m[0]))];
    return {
      id, href, maker: car ? car[1] : '', slug: car ? car[2] : '', h1: h1.slice(0, 90),
      year: th['年式(初度登録)'] || '', insp: th['車検'] || '', km: th['走行距離'] || '', color: zen(th['車体色'] || ''), handle: th['ハンドル'] || '',
      vin: zen(th['車台番号下3桁'] || th['車台番号下３桁'] || '').replace(/[^0-9A-Z]/gi, ''), tm: zen(th['ミッション'] || ''), cc: th['排気量'] || '',
      total: man(th['支払総額(税込)']), shop: zen(shopEl ? shopEl.textContent : ''), addr: zen((th['住所'] || '').replace(/MAPを開く/, '')), imgs
    };
  };

  WG.gooDetails = async (ids) => {
    WG.gdet = WG.gdet || JSON.parse(localStorage.getItem('WG_gdet') || '{}');
    const byId = Object.fromEntries((WG.goo || JSON.parse(localStorage.getItem('WG_goo') || '[]')).map(x => [x.id, x]));
    WG.status = { phase: 'goo-detail', done: 0, total: ids.length, err: [] };
    for (const id of ids) {
      if (WG.gdet[id]) { WG.status.done++; continue; }
      const href = (byId[id] || {}).href;
      if (!href) { WG.status.err.push([id, 'no href']); WG.status.done++; continue; }
      try {
        const html = await get(href);
        WG.gdet[id] = html ? WG.parseGooDetail(html, id, href) : { id, gone: true };
      } catch (e) {
        WG.status.err.push([id, String(e)]);
        if (String(e).includes('STOP')) { WG.status.stopped = String(e); break; }
      }
      WG.status.done++;
      try { localStorage.setItem('WG_gdet', JSON.stringify(WG.gdet)); } catch (e) {}
      await sleep(jitter(...WG.DELAY));
    }
    WG.status.finished = true;
    return WG.status;
  };

  WG.dumpGooList = () => JSON.stringify(WG.goo);

  // ---- daily diff against data/cars.json (the published state) – only changes go back to the container ----
  // Goo-net rows that match a Cornes/Carsensor car (same brand+year, close mileage, same price) or that data/goo_dups.json
  // already maps to one are skipped. Returns: sold = Goo cars on the site that are no longer listed, price = [gid, body, total]
  // (万円) of Goo cars on the site whose price changed, fresh = candidate rows (need a detail page): gid, b, body, total, year, km, title.
  const BM = { FE: 'FERRARI', LG: 'LAMBO', RR: 'ROLLSROYCE', PO: 'PORSCHE', BE: 'BENTLEY', MS: 'MASERATI', ML: 'MCLAREN' };
  WG.gid = x => 'G' + x.href.split('/')[4] + '-' + x.id;
  WG.gooMatch = (l, cands) => {
    const b = BM[l.b], near = (a, c, t) => a && c && Math.abs(a - c) <= t;
    for (const r of cands) {
      if (r.brand !== b || r.year !== l.year) continue;
      if (near(r.km, l.km, Math.max(1500, Math.floor((l.km || 0) / 10))) && ((l.body && r.incl === l.body) || (l.total && r.total === l.total))) return r.id;
      if (l.body && r.incl === l.body && r.total === l.total) return r.id;
    }
    return null;
  };
  WG.gooDiff = async (branch = 'main') => {
    const raw = f => fetch(`https://raw.githubusercontent.com/WARMGLOW-JP/Malaysia_Vehicles/${branch}/data/${f}?t=${Date.now()}`).then(r => r.ok ? r.json() : {});
    const cars = await raw('cars.json'), dups = await raw('goo_dups.json');
    const base = cars.filter(c => c.src !== 'goonet'), ids = new Set(base.map(c => c.id));
    const mine = Object.fromEntries(cars.filter(c => c.src === 'goonet').map(c => [c.id, c]));
    const fresh = [], price = [], seen = new Set(); WG.gooNeed = [];
    for (const x of WG.goo) {
      const g = WG.gid(x);
      if (ids.has(dups[g]) || WG.gooMatch(x, base)) continue;
      seen.add(g);
      if (mine[g]) { if (mine[g].incl !== x.body || mine[g].total !== x.total) price.push([g, x.body / 1e4, x.total / 1e4].join('\t')); continue; }
      fresh.push([g, x.b, x.body / 1e4, x.total / 1e4, x.year, x.km, x.title.slice(0, 40)].join('\t')); WG.gooNeed.push(x.id);
    }
    return { n: WG.goo.length, sold: Object.keys(mine).filter(g => !seen.has(g)), price, fresh, need: WG.gooNeed.length };
  };
  // photos: dir:prefix:items;…  item = suffix or a~b (numeric run, zero padded) → https://picture1.goo-net.com/<dir>/J/<prefix><suffix>.jpg
  WG.gooImgEnc = (imgs) => {
    const g = []; for (const u of imgs || []) { const m = u.match(/goo-net\.com\/(.+)\/J\/([^/]+)\.jpg$/); if (!m) continue; if (g.length && g[g.length - 1][0] === m[1]) g[g.length - 1][1].push(m[2]); else g.push([m[1], [m[2]]]); }
    return g.map(([dir, fs]) => {
      let p = fs[0]; for (const f of fs) while (!f.startsWith(p)) p = p.slice(0, -1);
      if (fs.length > 1) p = p.replace(/\d+$/, ''); else p = '';
      const out = []; let i = 0; const sf = fs.map(f => f.slice(p.length));
      while (i < sf.length) { let j = i; while (j + 1 < sf.length && /^\d+$/.test(sf[j + 1]) && /^\d+$/.test(sf[j]) && sf[j + 1].length === sf[i].length && +sf[j + 1] === +sf[j] + 1) j++; out.push(j > i + 1 ? sf[i] + '~' + sf[j] : j > i ? sf[i] + ',' + sf[j] : sf[i]); i = j + 1; }
      return dir + ':' + p + ':' + out.join(',');
    }).join(';');
  };
  WG.gooDiffTsv = d => [...d.sold.map(g => 'S\t' + g), ...d.price.map(r => 'P\t' + r), ...d.fresh.map(r => 'F\t' + r)].join('\n');
  // compact detail lines: id, slug, year, insp, km, color, handle, vin, tm, cc, shop, addr, imgs (dir:f1,f2;dir:f3)
  WG.dumpGooDetailTsv = (ids) => ids.filter(i => WG.gdet[i]).map(i => {
    const d = WG.gdet[i]; if (d.gone) return i + '\tGONE';
    return [WG.gid(d), d.slug, d.year, d.insp.replace(/\s*納期.*$/, ''), d.km, d.color, d.handle, d.vin, d.tm, d.cc, d.shop, d.addr, WG.gooImgEnc(d.imgs)].map(v => String(v ?? '').replace(/\t/g, ' ')).join('\t');
  }).join('\n');
  // photo URLs share long prefixes: store them once per car (→ data/scrape/goo_detail.json)
  WG.dumpGooDetail = (ids = Object.keys(WG.gdet || {})) => JSON.stringify(Object.fromEntries(ids.filter(i => WG.gdet[i]).map(i => [i, WG.gdet[i]])));
})(window.WG);
