// Base URL de l'API
// Priorité:
// 1) VITE_API_BASE défini dans l'environnement (Netlify)
// 2) En développement: http://localhost:4000
// 3) En production: chaîne vide pour utiliser le même origin si jamais non configuré
export const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE ??
  ((import.meta as any)?.env?.DEV ? 'http://localhost:4000' : '');

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    credentials: 'include',
  });
  if (!res.ok) {
    let msg = await res.text().catch(() => '');
    try { const j = JSON.parse(msg); msg = j.error || msg; } catch {}
    throw new Error(msg || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}
