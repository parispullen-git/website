/* /foxx-files/ on parispullen.com: the weekly posts, written in the content manager at os.memberkey.site/parispullen.
   The pages are built by foxx/page.php on parispullen.memberkey.site, so a post that is published or unlocks there
   shows up here by itself. Nothing on this side needs a deploy. */
const FROM = 'https://parispullen.memberkey.site/foxx/page.php';
const VIEWS = { '': 'list', 'style.css': 'css', 'sitemap.xml': 'sitemap', 'llms.txt': 'llms' };

export async function onRequest({ request, params, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const url = new URL(request.url), path = (params.path || []).join('/');
  if (path && url.pathname.endsWith('/')) return Response.redirect(`${url.origin}/foxx-files/${path}`, 301);
  if (!path && !url.pathname.endsWith('/')) return Response.redirect(`${url.origin}/foxx-files/`, 301);

  // The style sheet's ?v= goes along, so a new version is fetched instead of the copy saved here.
  const v = (url.searchParams.get('v') || '').replace(/\D/g, '').slice(0, 12);
  const query = path in VIEWS ? `view=${VIEWS[path]}${v && `&v=${v}`}` : /^[a-z0-9][a-z0-9-]{1,70}$/.test(path) ? `id=${path}` : '';
  if (query) {
    let page;
    try { page = await fetch(`${FROM}?${query}`, { cf: { cacheTtlByStatus: { '200-299': 300, '404': 60, '500-599': 0 }, cacheEverything: true } }); } catch { /* answered below */ }
    if (page?.ok) {
      const headers = new Headers({ 'Content-Type': page.headers.get('Content-Type'), 'Cache-Control': page.headers.get('Cache-Control') || 'public, max-age=300', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Strict-Transport-Security': 'max-age=31536000' });
      return new Response(request.method === 'HEAD' ? null : page.body, { headers });
    }
    // Only a real "not found" may be a 404. Anything else is a hiccup, and a 503 tells Google to come back.
    if (page?.status !== 404) return new Response('Back in a minute.', { status: 503, headers: { 'Retry-After': '600', 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const lost = await env.ASSETS.fetch(new URL('/404', url));
  return new Response(lost.body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
