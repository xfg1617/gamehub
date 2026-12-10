// Cloudflare Pages Function (made by build.py from assets/site/seo.json, don't edit by hand; SEO PAGE).
// gamehub.us.com/bowling serves the GameHub page (which opens the game) with its own title, description and picture,
// so Google and chat apps show the game instead of the home page.
const T = "Play Bowling online free \u00b7 GameHub", D = "Step up to the lane. Grab the ball, flick it at the pins and watch them fly. Full 10-frame scoring with strikes and spares. Play free with friends or the computer, right in your browser.", U = "https://gamehub.us.com/bowling", IMG = "https://gamehub.us.com/og/bowling.png";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export async function onRequest(context) {
  const { request, env } = context;
  const page = await env.ASSETS.fetch(new Request(new URL('/', request.url), { headers: request.headers }));
  if (!(page.headers.get('content-type') || '').includes('text/html')) return page;
  let html = await page.text();
  const set = (prop, val) => { html = html.replace(new RegExp(`(<meta (?:property|name)="${prop}" content=")[^"]*(")`), `$1${esc(val)}$2`); };
  set('og:title', T); set('twitter:title', T); set('og:description', D); set('twitter:description', D); set('description', D);
  set('og:image', IMG); set('twitter:image', IMG); set('og:url', U);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(T)}</title>`).replace('</head>', `<link rel="canonical" href="${U}">\n</head>`);
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
