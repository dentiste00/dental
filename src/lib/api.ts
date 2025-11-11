// Base URL de l'API
// Priorité:
// 1) VITE_API_BASE défini dans l'environnement (Netlify)
// 2) En local: http://localhost:4000
// 3) En production: chaîne vide pour utiliser le même origin (et laisser Netlify/Vercel proxy /api/*)
const env: any = (import.meta as any)?.env || {};
const explicit = typeof env.VITE_API_BASE === 'string' ? env.VITE_API_BASE.trim() : undefined;
const isLocalHost = typeof window !== 'undefined' && !!window.location && (
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname.startsWith('192.168.') ||
  window.location.hostname.startsWith('10.')
);

// Si VITE_API_BASE pointe vers une URL locale mais que l'app n'est pas servie en local,
// on l'ignore pour éviter d'appeler localhost en production.
const isLocalUrl = (u?: string) => {
  if (!u) return false;
  try {
    const h = new URL(u).hostname;
    return h === 'localhost' || h === '127.0.0.1' || h.startsWith('192.168.') || h.startsWith('10.');
  } catch {
    return false;
  }
};

const preferSameOrigin = typeof window !== 'undefined' && !!window.location && (
  window.location.hostname.endsWith('.vercel.app') ||
  window.location.hostname.endsWith('.netlify.app') ||
  window.location.hostname === 'dental-pro-tau.vercel.app'
);

const useExplicit = explicit && explicit.length > 0 && (!isLocalUrl(explicit) || isLocalHost) && !preferSameOrigin;

// In Vite dev (port 8080), use same-origin so the dev proxy forwards /api to 4000.
const isViteDev = typeof window !== 'undefined' && window.location && window.location.port === '8080';

export const API_BASE = useExplicit
  ? explicit!
  : (preferSameOrigin || isViteDev
      ? ''
      : (isLocalHost ? 'http://localhost:4000' : 'https://dentalppro-production.up.railway.app'));

if (env.DEV) {
  // Aide debug: savoir vers quelle base l'app pointe
  // eslint-disable-next-line no-console
  console.debug('[api] API_BASE =', API_BASE || '(same-origin)');
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const headers = { 'Content-Type': 'application/json', ...(init?.headers || {}) } as Record<string, string>;
  const res = await fetch(url, { ...init, headers, credentials: 'include', mode: 'cors' });
  if (!res.ok) {
    let msg = await res.text().catch(() => '');
    try { const j = JSON.parse(msg); msg = j.error || msg; } catch {}
    const noAuthRedirect = String(headers['X-Skip-Auth-Redirect'] || headers['x-skip-auth-redirect'] || '').toLowerCase() === '1';
    if (res.status === 401 && !path.includes('/auth/login') && !noAuthRedirect) {
      // clear invalid cookie client-side and redirect to /auth
      try { document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'; } catch {}
      if (typeof window !== 'undefined' && window.location.pathname !== '/auth') {
        window.location.href = '/auth';
      }
    }
    throw new Error(msg || `HTTP ${res.status}`);
  }
  // 204 No Content: ne pas tenter de parser le JSON
  if (res.status === 204) {
    return undefined as unknown as T;
  }

  // Si la réponse n'a pas de corps JSON, renvoyer undefined
  const contentLength = res.headers.get('content-length');
  const contentType = res.headers.get('content-type') || '';
  if (contentLength === '0' || contentType.indexOf('application/json') === -1) {
    return undefined as unknown as T;
  }

  return res.json() as Promise<T>;
}
