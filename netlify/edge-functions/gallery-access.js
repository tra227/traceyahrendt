const encoder = new TextEncoder();
// Browsers limit persistent cookie lifetimes; renew on each gallery visit.
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;
const prefix = '/client-area/';
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
async function sign(secret, value) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
export async function verifyPassword(password, expected) {
  // Compare fixed-length digests to avoid revealing password length or prefixes.
  // Environment variables contain the chosen password, not a precomputed hash.
  const digest = async value => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
  const [actualDigest, expectedDigest] = await Promise.all([digest(password), digest(expected)]);
  return equal(actualDigest, expectedDigest);
}
function secure(response, allowScripts = false) {
  const result = new Response(response.body, response);
  result.headers.set('Cache-Control', 'private, no-store, max-age=0');
  result.headers.set('Netlify-CDN-Cache-Control', 'no-store');
  result.headers.set('CDN-Cache-Control', 'no-store');
  result.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  // Native POST forms need their same-origin Origin header for CSRF checks.
  // no-referrer makes browsers send Origin: null, rejecting valid logins.
  result.headers.set('Referrer-Policy', 'same-origin');
  result.headers.set('X-Content-Type-Options', 'nosniff');
  result.headers.set('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  if (allowScripts) result.headers.set('Content-Security-Policy', result.headers.get('Content-Security-Policy') + "; script-src 'self'");
  return result;
}
function unavailable(code) {
  // Safe diagnostics only: never include variable values or exception details.
  return new Response('Gallery unavailable', {status:503, headers:{'X-Gallery-Error':code}});
}
function login(error = false, clientArea = false) {
  const galleryField = clientArea ? '<label for="gallery">Gallery name</label><input id="gallery" name="gallery" type="text" autocomplete="username" placeholder="smith-family" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="100" autocapitalize="none" spellcheck="false" required>' : '';
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Client Area | Tracey Ahrendt</title><style>body{font:18px system-ui;background:#faf8f5;color:#302c29;max-width:440px;margin:8vh auto;padding:24px}a{color:inherit}h1{font:normal 2.5rem Georgia}input,button{box-sizing:border-box;width:100%;padding:14px;margin:12px 0 24px;font:inherit}button{background:#302c29;color:white;border:0;cursor:pointer}input{border:1px solid #8c8178;border-radius:3px}label{display:block}</style><main><a href="/">Tracey Ahrendt · Home</a><h1>${clientArea ? 'Client Area' : 'Private photo gallery'}</h1><p>${clientArea ? 'Enter the gallery name and password shared with you to view your photos.' : 'Enter the password shared with you to view your photos.'}</p>${error ? '<p role="alert">Gallery name or password incorrect. Please try again.</p>' : ''}<form method="post"${clientArea ? ' action="/client-area/_login"' : ''}>${galleryField}<label for="password">Gallery password</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="256"><button>View photos</button></form></main></html>`, {status: error ? 401 : 200, headers: {'Content-Type':'text/html; charset=utf-8'}});
}
async function readForm(request) {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let body = '';
  let length = 0;
  if (reader) while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 2048) { await reader.cancel(); return null; }
    body += decoder.decode(value, {stream: true});
  }
  return new URLSearchParams(body + decoder.decode());
}
export default async function handler(request, context) {
  const url = new URL(request.url);
  // Run on every path so alternate encoded paths cannot bypass the guard.
  let path;
  try { path = decodeURIComponent(url.pathname).replaceAll('\\', '/').replace(/\/+/g, '/'); }
  catch { return secure(new Response('Invalid path', {status:400})); }
  // Private photos must never be transformed into separately cached CDN URLs.
  if (path === '/.netlify/images' || path.startsWith('/.netlify/images/')) return secure(new Response('Not found', {status:404}));
  if (path !== '/client-area' && !path.startsWith(prefix)) return context.next();
  // Canonical paths also ensure the login rate-limit route cannot be bypassed
  // by encoding characters or repeating separators.
  if (path !== url.pathname) return secure(new Response('Invalid path', {status:400}));
  try {
    if (url.protocol !== 'https:') return secure(new Response('HTTPS required', {status:403}));
    const clientArea = ['/client-area', '/client-area/', '/client-area/_login'].includes(path);
    if (clientArea && ['GET', 'HEAD'].includes(request.method)) return secure(login(false, true));
    let form;
    if (request.method === 'POST') {
      if (request.headers.get('origin') !== url.origin) return secure(new Response('Forbidden', {status:403}));
      if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return secure(new Response('Unsupported form', {status:415}));
      form = await readForm(request);
      if (!form) return secure(new Response('Form too large', {status:413}));
    }
    if (clientArea && (request.method !== 'POST' || path !== '/client-area/_login')) return secure(new Response('Method not allowed', {status:405}));
    const slug = clientArea ? (form.get('gallery') || '').trim().toLowerCase() : path.slice(prefix.length).split('/')[0];
    if (slug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return secure(clientArea ? login(true, true) : new Response('Not found', {status:404}));
    const variable = `GALLERY_PASSWORD_${slug.replaceAll('-', '_').toUpperCase()}`;
    const configuredPassword = Netlify.env.get(variable);
    const secret = Netlify.env.get('GALLERY_SESSION_SECRET');
    if (typeof configuredPassword !== 'string' || !configuredPassword.trim() || configuredPassword.length > 256) return secure(clientArea ? login(true, true) : unavailable('password-config'));
    if (!secret || secret.length < 43) return secure(clientArea ? login(true, true) : unavailable('session-config'));
    const cookieName = `__Host-gallery-${slug}`;
    const token = (request.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith(cookieName + '='))?.slice(cookieName.length + 1) || '';
    const [version, signature, extra] = token.split('.');
    // Honor unexpired legacy cookies, upgrading them on the next gallery visit.
    const validVersion = version === 'v2' || (/^\d+$/.test(version || '') && Number(version) > Math.floor(Date.now() / 1000));
    const authenticated = extra === undefined && validVersion && equal(signature || '', await sign(secret, `${slug}:${configuredPassword}:${version}`));
    const persistentCookie = async () => `${cookieName}=v2.${await sign(secret, `${slug}:${configuredPassword}:v2`)}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${COOKIE_MAX_AGE}`;
    if (request.method === 'POST') {
      if (!clientArea && path !== `${prefix}${slug}/_login`) return secure(new Response('Not found', {status:404}));
      const password = form.get('password') || '';
      if (password.length > 256 || !await verifyPassword(password, configuredPassword)) return secure(login(true, clientArea));
      return secure(new Response(null, {status:303, headers:{Location:`${prefix}${slug}/`, 'Set-Cookie':await persistentCookie()}}));
    }
    if (!['GET', 'HEAD'].includes(request.method)) return secure(new Response('Method not allowed', {status:405}));
    if (!authenticated) {
      if (path === `${prefix}${slug}/_login`) return secure(login());
      return secure(new Response(null, {status:303, headers:{Location:`${prefix}${slug}/_login`}}));
    }
    if (path === `${prefix}${slug}/_login`) return secure(new Response(null, {status:303, headers:{Location:`${prefix}${slug}/`}}));
    const response = secure(await context.next(), true);
    if (path === `${prefix}${slug}/` || path === `${prefix}${slug}/index.html`) response.headers.set('Set-Cookie', await persistentCookie());
    return response;
  } catch {
    // Never expose a protected file when configuration or authentication fails.
    return secure(unavailable('runtime'));
  }
}
export const config = { path: '/*', onError: 'fail' };
