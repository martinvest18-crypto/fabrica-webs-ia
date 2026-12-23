/**
 * API de Search Console con una cuenta de servicio. Sin librerías: JWT RS256 firmado con node:crypto.
 * Docs: developers.google.com/webmaster-tools/v1 y developers.google.com/identity/protocols/oauth2/service-account
 */
import { createSign } from 'node:crypto';
import type { SearchData, SearchRow, SitemapEntry } from './types.ts';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://www.googleapis.com/webmasters/v3/sites';
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';

export type Http = (url: string, init: RequestInit) => Promise<Response>;

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

/** Lee el JSON del secreto sin mostrar nunca su contenido en los errores. */
export function parseServiceAccount(json: string): ServiceAccount {
  let data: Partial<ServiceAccount> | null = null;
  try {
    data = JSON.parse(json);
  } catch {
    // Se informa abajo, sin el texto original: podría contener la clave.
  }
  if (!data?.client_email || !data.private_key) {
    throw new Error(
      'El secreto GSC_SERVICE_ACCOUNT no es válido: pega el contenido completo del archivo JSON de Google.',
    );
  }
  return { client_email: data.client_email, private_key: data.private_key };
}

export function signedJwt(sa: ServiceAccount, now: Date): string {
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const iat = Math.floor(now.getTime() / 1000);
  const claims = { iss: sa.client_email, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 };
  const input = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc(claims)}`;
  return `${input}.${createSign('RSA-SHA256').update(input).sign(sa.private_key, 'base64url')}`;
}

async function explain(res: Response, what: string): Promise<Error> {
  const body = await res.text();
  let msg = '';
  try {
    const e = JSON.parse(body);
    msg = e.error?.message ?? e.error_description ?? '';
  } catch {
    // Respuesta que no es JSON: basta con el código HTTP.
  }
  let hint = '';
  if (/has not been used|is disabled/i.test(msg)) {
    hint = ' Activa "Google Search Console API" en tu proyecto de Google Cloud.';
  } else if (res.status === 403) {
    hint =
      ' Añade el correo de la cuenta de servicio en Search Console → Ajustes → Usuarios y permisos.';
  }
  return new Error(`${what}: Google respondió HTTP ${res.status}${msg ? ` (${msg})` : ''}.${hint}`);
}

export async function accessToken(json: string, now: Date, http: Http): Promise<string> {
  const sa = parseServiceAccount(json);
  let assertion: string;
  try {
    assertion = signedJwt(sa, now);
  } catch {
    throw new Error('La clave privada de GSC_SERVICE_ACCOUNT está incompleta o dañada.');
  }
  const res = await http(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!res.ok) throw await explain(res, 'Inicio de sesión');
  const { access_token } = (await res.json()) as { access_token?: string };
  if (!access_token) throw new Error('Google no devolvió un token de acceso.');
  return access_token;
}

/** Los contadores de Google pueden llegar como número o como texto; si faltan, null. */
const count = (v: unknown): number | null =>
  v === undefined || v === null || Number.isNaN(Number(v)) ? null : Number(v);

interface ApiSitemap {
  path: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  errors?: number | string;
  warnings?: number | string;
  contents?: { type?: string; submitted?: number | string }[];
}

export function toEntry(s: ApiSitemap): SitemapEntry {
  const submitted = (s.contents ?? []).map((c) => count(c.submitted)).filter((n) => n !== null);
  const read = s.lastDownloaded ?? null;
  return {
    path: s.path,
    lastSubmitted: s.lastSubmitted ?? null,
    lastDownloaded: read,
    isPending: s.isPending ?? false,
    errors: count(s.errors),
    warnings: count(s.warnings),
    discovered: read && submitted.length > 0 ? submitted.reduce((a, b) => a + b, 0) : null,
  };
}

export async function fetchSitemaps(
  token: string,
  property: string,
  http: Http,
): Promise<SitemapEntry[]> {
  const res = await http(`${API}/${encodeURIComponent(property)}/sitemaps`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await explain(res, 'Sitemaps');
  const { sitemap = [] } = (await res.json()) as { sitemap?: ApiSitemap[] };
  return sitemap.map(toEntry);
}

interface ApiRow {
  keys: [string];
  clicks: number;
  impressions: number;
  position: number;
}

async function query(
  token: string,
  property: string,
  body: { startDate: string; endDate: string; dimensions: string[]; rowLimit: number },
  http: Http,
): Promise<SearchRow[]> {
  const res = await http(`${API}/${encodeURIComponent(property)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, type: 'web', dataState: 'final' }),
  });
  if (!res.ok) throw await explain(res, 'Rendimiento');
  const { rows = [] } = (await res.json()) as { rows?: ApiRow[] };
  return rows.map((r) => ({
    key: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    position: r.position,
  }));
}

export async function fetchSearch(
  token: string,
  property: string,
  range: { startDate: string; endDate: string },
  http: Http,
): Promise<SearchData> {
  const ask = (dimension: string, rowLimit: number) =>
    query(token, property, { ...range, dimensions: [dimension], rowLimit }, http);
  const [days, queries, pages] = await Promise.all([
    ask('date', 100),
    ask('query', 100),
    ask('page', 100),
  ]);
  return { ...range, days: days.map(({ key, ...d }) => ({ date: key, ...d })), queries, pages };
}
