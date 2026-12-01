// Cloudflare Pages Function: street views for "Where Am I?" (Nov 2026, Inna chose Mapillary).
// The Mapillary key stays here on the server (Cloudflare → Pages → gamehub → Settings → Variables and Secrets:
// MAPILLARY_TOKEN, "Secret", the app's Client Token MLY|...). The page asks:
//   /api/mly?lat=..&lon=..&seed=N[&img=<id>]
// and gets one street view near that spot (360° when there is one) plus a few more pictures along the same street
// (the arrows in the game), or { ok: 0 } when there is nothing there (the game then tries a spare street).
// Mapillary picture links expire after a while, so they are fetched when a round starts, never stored in the page.
const OK_HOSTS = /(^|\.)gamehub\.us\.com$|(^|\.)gamehub-8w2\.pages\.dev$|^localhost$/;
const API = 'https://graph.mapillary.com';
const F = 'id,is_pano,camera_type,width,height,thumb_2048_url,thumb_original_url,computed_compass_angle,compass_angle,sequence,creator,computed_geometry,geometry';
const json = (o, status = 200, cache = 0) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': cache ? `public, max-age=${cache}` : 'no-store' } });

// a full 360 picture (one wide image all the way round, twice as wide as tall); other "panoramas" don't wrap round
const full = (x) => !!(x && x.is_pano && /spherical|equirectangular/.test(x.camera_type || '') && x.width && x.height && Math.abs(x.width / x.height - 2) < 0.1);
// 0 = full 360, 1 = wide photo, 2 = square-ish / upright photo (the game shows these whole, never cut)
const kind = (x) => (full(x) ? 0 : x && x.width && x.height && x.width < x.height * 1.25 ? 2 : 1);
// Inna, Dec 1 2026 ("some images are still very low quality"): prefer daylight pictures (sun >= 8 degrees up), at least
// 4000 px wide, Mapillary's quality score >= 0.7; night shots and cheap cameras look blurry and grainy
function sunUp(lat, lon, ms) {
  const t = new Date(ms), r = Math.PI / 180, n = Math.floor((t - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5);
  const dec = 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365), b = 2 * Math.PI * (n - 81) / 364;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const ha = ((t.getUTCHours() * 60 + t.getUTCMinutes() + lon * 4 + eot) / 4 - 180) * r;
  return Math.asin(Math.sin(lat * r) * Math.sin(dec * r) + Math.cos(lat * r) * Math.cos(dec * r) * Math.cos(ha)) / r;
}
const goodPic = (x) => { const c = (x.computed_geometry || x.geometry || {}).coordinates;
  return full(x) && (x.quality_score || 0) >= 0.7 && x.width >= 4000 && !!x.captured_at && !!c && sunUp(c[1], c[0], x.captured_at) >= 8; };
const geom = (im) => (im.computed_geometry || im.geometry || {}).coordinates || null;
function metres(a, b) {   // [lon, lat]
  const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos(((a[1] + b[1]) / 2) * r), y = (b[1] - a[1]) * r;
  return Math.sqrt(x * x + y * y) * 6371000;
}

// a function that waits at most `ms` for an answer (Mapillary can be slow; the street walk is optional)
const within = (p, ms, dflt) => Promise.race([p, new Promise((r) => setTimeout(() => r(dflt), ms))]);

export async function onRequestGet({ request, env }) {
  // /api/mly?check=1 : a health check anyone can open in a browser. It says only whether the key is set and whether
  // Mapillary accepts it (never the key itself), so a "street didn't load" problem can be found quickly.
  const q0 = new URL(request.url);
  if (q0.searchParams.get('check')) {
    const k = (env.MAPILLARY_TOKEN || '').trim(), t0 = Date.now();
    if (!k) return json({ key: 'missing', fix: 'Cloudflare > Workers & Pages > gamehub > Settings > Variables and Secrets: add MAPILLARY_TOKEN (Secret), then redeploy' });
    const bare = k.replace(/^(OAuth|Bearer)\s+/i, ''), Q = '/images?fields=id&limit=3&bbox=-73.9870,40.7570,-73.9840,40.7600';
    const one = async (how, q = Q) => { const t = Date.now(); try {
        const r = how === 'header' ? await fetch(API + q, { headers: { Authorization: 'OAuth ' + bare } })
                                   : await fetch(API + q + (q.includes('?') ? '&' : '?') + 'access_token=' + encodeURIComponent(bare));
        const txt = await r.text(); let j = {}; try { j = JSON.parse(txt); } catch (e) {}
        return { status: r.status, pictures_found: j.id ? 1 : (j.data || []).length, error: (j.error && j.error.message) || '',
                 answer_start: txt.slice(0, 60), seconds: (Date.now() - t) / 1000 };
      } catch (e) { return { error: String(e).slice(0, 80) }; } };
    const parts = bare.split('|');
    return json({ key: 'set', looks_like: /^MLY\|\d+\|[A-Za-z0-9]+$/.test(bare) ? 'MLY|number|letters (good)' : 'odd shape: ' + parts.length + ' parts, has spaces: ' + /\s/.test(bare) + ', has quotes: ' + /["']/.test(bare),
      length: bare.length, app_number: parts[1] || '', with_header: await one('header'), with_link: await one('link'),
      one_picture: await one('link', '/1003100710348732?fields=id,is_pano,thumb_256_url') });
  }
  const from = request.headers.get('origin') || request.headers.get('referer') || '';
  let host = ''; try { host = new URL(from).hostname; } catch (e) {}
  if (!OK_HOSTS.test(host)) return json({ ok: 0, why: 'not allowed' }, 403);
  const key = (env.MAPILLARY_TOKEN || '').trim();
  if (!key) return json({ ok: 0, why: 'no key' });
  const u = new URL(request.url), lat = +u.searchParams.get('lat'), lon = +u.searchParams.get('lon');
  const seed = Math.abs(parseInt(u.searchParams.get('seed'), 10) || 0) % 4, img = (u.searchParams.get('img') || '').replace(/\D/g, '');
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return json({ ok: 0, why: 'bad spot' }, 400);

  // the same spot + seed gives the same answer for 30 minutes (fewer calls to Mapillary)
  const cache = caches.default, ck = new Request(`https://mly.cache/${lat.toFixed(4)},${lon.toFixed(4)},${seed},${img}`);
  const hit = await cache.match(ck); if (hit) return hit;

  // Mapillary wants "Authorization: OAuth MLY|..." (a Bearer header is ignored and every search comes back empty)
  // checked on the live site (Nov 28): a single picture answers fast with the key in the link; searches answered with
  // the key in the header (the link version came back empty), so each kind of call uses the way that worked
  const bare = key.replace(/^(OAuth|Bearer)\s+/i, '');
  const get = async (path) => {
    const one = path.startsWith('/images') ? null : 'access_token=' + encodeURIComponent(bare);
    const r = await fetch(API + path + (one ? (path.includes('?') ? '&' : '?') + one : ''),
                          one ? {} : { headers: { Authorization: 'OAuth ' + bare } });
    let j = null; try { j = await r.json(); } catch (e) {}
    return j || { error: { code: r.status } };
  };
  // busy streets have thousands of pictures: Mapillary refuses big boxes there ("reduce the amount of data"), so start
  // small (~90 m across) and only widen while nothing is found
  const near = async (la, lo) => {
    for (const d of [0.0004, 0.0008, 0.0015, 0.003, 0.006, 0.012, 0.02]) {
      const bb = `${(lo - d).toFixed(5)},${(la - d).toFixed(5)},${(lo + d).toFixed(5)},${(la + d).toFixed(5)}`;
      const NF = 'id,is_pano,camera_type,width,height,computed_geometry,geometry,sequence,quality_score,captured_at';
      let j = await get(`/images?fields=${NF}&is_pano=true&limit=200&bbox=${bb}`);   // only panoramas
      if (j.error) j = await get(`/images?fields=${NF}&is_pano=true&limit=25&bbox=${bb}`);
      if (j.error) return [];
      const list = (j.data || []).filter(geom);
      if (list.some(goodPic) || (d >= 0.006 && list.some(full))) return list;   // keep looking further out for a good 360 view
    }
    return [];
  };
  // the street: the other pictures of the same drive / walk, in order, at least ~10 m apart, up to 5 each way
  const walkFor = async (pick) => {
    let walk = [pick];
    const sq = pick.sequence && await within(get(`/images?sequence_ids=${encodeURIComponent(pick.sequence)}&fields=id,captured_at,computed_geometry,geometry`), 4000, null);
    const seq = ((sq && sq.data) || []).filter(geom);
    seq.sort((a, b) => (a.captured_at || 0) - (b.captured_at || 0) || (a.id < b.id ? -1 : 1));
    const at = seq.findIndex((x) => x.id === pick.id);
    if (at >= 0) {
      const keep = (dir) => { const out = []; let last = geom(pick);
        for (let i = at + dir; i >= 0 && i < seq.length && out.length < 5; i += dir) { const g = geom(seq[i]); if (metres(last, g) >= 10 && metres(geom(pick), g) < 400) { out.push(seq[i].id); last = g; } }
        return out; };
      const back = keep(-1).reverse(), fwd = keep(1), ids = back.concat(fwd);
      if (ids.length) {
        const d = await within(get(`/images?image_ids=${ids.join(',')}&fields=id,is_pano,camera_type,width,height,quality_score,thumb_2048_url,thumb_original_url,computed_compass_angle,compass_angle`), 4000, null);
        // only pictures of the same kind, so walking never jumps from a 360 view to a flat photo (or a sideways one)
        const by = {}; ((d && d.data) || []).forEach((x) => { if (x.thumb_2048_url && kind(x) === kind(pick) && (x.quality_score == null || x.quality_score >= 0.5)) by[x.id] = x; });
        walk = back.map((i) => by[i]).filter(Boolean).concat([pick], fwd.map((i) => by[i]).filter(Boolean));
      }
    }
    return walk;
  };
  const load = async (id) => { const im = await get(`/${id}?fields=${F}`); return im && im.id && im.thumb_2048_url && geom(im) ? im : null; };
  try {
    let pick = null, walk = null;
    if (img) { pick = await load(img); if (pick && !full(pick)) pick = null; if (pick) walk = await walkFor(pick); }   // hand-checked (tools/geo/check_streets.py)
    if (!pick || walk.length < 3) {
      // search near the spot: 360 views first, then wide photos; take the first one on a street you can walk along
      const list = (await near(lat, lon)).filter(full);   // only full 360 views (Inna, Nov 30 2026)
      list.sort((a, b) => goodPic(b) - goodPic(a) || metres([lon, lat], geom(a)) - metres([lon, lat], geom(b)) || (a.id < b.id ? -1 : 1));
      const seqs = [], order = [];
      list.forEach((x) => { if (!seqs.includes(x.sequence)) { seqs.push(x.sequence); order.push(x); } });
      const tries = order.slice(seed % Math.max(1, Math.min(order.length, 2))).slice(0, 3);
      for (const c of tries) {
        const im = await load(c.id); if (!im) continue;
        const w = await walkFor(im);
        if (!pick || w.length > walk.length) { pick = im; walk = w; }
        if (walk.length >= 3) break;
      }
    }
    if (!pick) { const res = json({ ok: 0, why: 'none' }, 200, 120); await cache.put(ck, res.clone()); return res; }
    const view = (x) => ({ id: x.id, u: x.thumb_2048_url, h: Math.round(+(x.computed_compass_angle != null ? x.computed_compass_angle : x.compass_angle) || 0),
      r: x.width && x.height ? +(x.width / x.height).toFixed(3) : 0,
      o: x.thumb_original_url && x.width > 2048 ? x.thumb_original_url : '' });   // the full-size picture (sharper on big screens)   // r = width / height (shape of the picture)
    const res = json({ ok: 1, pano: full(pick), by: (pick.creator && pick.creator.username) || '', walk: walk.map(view), at: walk.indexOf(pick) }, 200, 1800);
    await cache.put(ck, res.clone());
    return res;
  } catch (e) { return json({ ok: 0, why: 'error', msg: String(e).slice(0, 80) }); }
}
