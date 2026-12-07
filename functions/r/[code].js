// Cloudflare Pages Function (made by build.py, don't edit by hand): link previews for room invites.
// gamehub.us.com/r/CODE serves the GameHub page; this only changes what a chat app SHOWS for the link:
// the game's banner and "Play Chess with Inna" (host with an account) or "Play Chess together" (guest host).
const SUPA = "https://kfydkerunjjdpcsjgmmw.supabase.co", KEY = "sb_publishable_tzwFBYzQ8bPoPLKgUMLqzQ_7kw7TCsk", SITE = "https://gamehub.us.com", GAMES = {"naval": "Sea Battle", "daily": "Daily Word", "blackjack": "Blackjack", "bowling": "Bowling", "bumpoff": "Bump Off", "caro": "Caro", "casefiles": "Case Files", "checkers": "Checkers", "chess": "Chess", "colorclash": "Uno", "digdeep": "Dig Deep", "dominoes": "Dominoes", "doodle": "Doodle Guess", "erasiege": "Era Siege", "fibber": "Bullshit", "c4": "Four-in-a-Row", "funny": "Say What!?", "geo": "Where Am I?", "guild": "Castles & Kings", "hedge": "Wall Maze", "impostor": "Find the Impostor", "isles": "Island Settlers", "kittens": "Kaboom Cats", "manor": "Whodunit", "poker": "Poker", "pool": "Pool", "random": "Random Game", "thirteen": "Thirteen", "tictactoe": "Tic-Tac-Toe", "trivia": "Trivia Rush", "tunnel": "Mine Saboteurs", "tycoon": "Landlord", "werewolf": "Werewolf", "wordconnect": "Word Connect", "wordduel": "Word Duel", "navalnet": "Sea Battle"};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export async function onRequest(context) {
  const { request, env, params } = context;
  const page = await env.ASSETS.fetch(new Request(new URL('/', request.url), { headers: request.headers }));
  const code = String(params.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (!code || !(page.headers.get('content-type') || '').includes('text/html')) return page;
  let info = null;
  try {
    const r = await fetch(`${SUPA}/rest/v1/rpc/room_preview`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code }) });
    if (r.ok) info = await r.json();
  } catch (e) {}
  const id = info && info.game, name = (id && GAMES[id]) || null;
  const title = name ? (info.host_account && info.host_name ? `Play ${name} with ${info.host_name}` : `Play ${name} together`) : 'Join my game on GameHub';
  const desc = name ? `Tap to join room ${code} on GameHub. Free, right in your browser.` : 'Play games with your friends on GameHub. Free, right in your browser.';
  const img = `${SITE}/og/${name ? (id === 'navalnet' ? 'naval' : id) : 'gamehub'}.png`;
  let html = await page.text();
  const set = (prop, val) => { html = html.replace(new RegExp(`(<meta (?:property|name)="${prop}" content=")[^"]*(")`), `$1${esc(val)}$2`); };
  set('og:title', title); set('twitter:title', title);
  set('og:description', desc); set('twitter:description', desc); set('description', desc);
  set('og:image', img); set('twitter:image', img); set('og:url', `${SITE}/r/${code}`);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} · GameHub</title>`);
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' } });
}
