/** Recogida con respuestas grabadas con la forma de la documentación oficial (sin red). */
import { generateKeyPairSync, verify } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildQuery } from '../src/cloudflare.ts';
import { collect } from '../src/collect.ts';
import { type Http, toEntry } from '../src/google.ts';
import { loadSnapshots, saveSnapshot } from '../src/store.ts';
import { entry, SITE, snap, withSitemaps } from './helpers.ts';

const now = new Date('2026-12-23T07:23:00Z');
// Claves generadas en el momento: no hay ninguna credencial guardada en el repositorio.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const gscServiceAccount = JSON.stringify({ client_email: 'panel@demo.test', private_key: pem });
const cloudflare = { cloudflareToken: 'token-de-prueba', cloudflareAccountId: 'a'.repeat(32) };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function google(url: string, init: RequestInit): Response {
  if (url === 'https://oauth2.googleapis.com/token') {
    const form = new URLSearchParams(String(init.body));
    expect(form.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer');
    const [head, claims, signature] = (form.get('assertion') ?? '').split('.') as [
      string,
      string,
      string,
    ];
    const ok = verify(
      'RSA-SHA256',
      Buffer.from(`${head}.${claims}`),
      publicKey,
      Buffer.from(signature, 'base64url'),
    );
    expect(ok).toBe(true);
    const c = JSON.parse(Buffer.from(claims, 'base64url').toString());
    expect(c.scope).toBe('https://www.googleapis.com/auth/webmasters.readonly');
    expect(c.exp - c.iat).toBe(3600);
    return json({ access_token: 'abc', expires_in: 3600, token_type: 'Bearer' });
  }
  expect(new Headers(init.headers).get('authorization')).toBe('Bearer abc');
  expect(url).toContain('/sites/https%3A%2F%2Ffabrica-webs-ia.pages.dev%2F/');
  if (url.endsWith('/sitemaps')) {
    return json({
      sitemap: [
        {
          path: `${SITE}/sitemap.xml?v=2`,
          lastSubmitted: '2026-12-23T19:00:00.000Z',
          isPending: true,
          isSitemapsIndex: false,
          type: 'sitemap',
          warnings: '0',
          errors: '0',
        },
      ],
    });
  }
  const body = JSON.parse(String(init.body));
  expect(body.dataState).toBe('final');
  if (body.dimensions[0] !== 'date') return json({ responseAggregationType: 'byProperty' });
  return json({
    rows: [{ keys: ['2026-12-20'], clicks: 0, impressions: 3, ctr: 0, position: 41.3 }],
  });
}

const cloudflareReply = {
  data: {
    viewer: {
      accounts: [
        {
          days: [{ count: 5, sum: { visits: 2 }, dimensions: { date: '2026-12-22' } }],
          pages: [{ count: 5, sum: { visits: 2 }, dimensions: { requestPath: '/' } }],
        },
      ],
    },
  },
  errors: null,
};

const http: Http = async (url, init) =>
  url.startsWith('https://api.cloudflare.com/') ? json(cloudflareReply) : google(url, init);

describe('recogida', () => {
  it('sin credenciales no llama a nadie y queda "sin conectar"', async () => {
    const s = await collect(SITE, {}, now, async () => {
      throw new Error('no debería haber llamadas');
    });
    expect([s.sitemaps.status, s.search.status, s.visits.status]).toEqual(
      Array(3).fill('sin-conectar'),
    );
  });

  it('con credenciales guarda lo que devuelven las APIs, sin rellenar días', async () => {
    const s = await collect(SITE, { gscServiceAccount, ...cloudflare }, now, http);
    expect(s.simulated).toBe(false);
    expect(s.sitemaps).toMatchObject({
      status: 'ok',
      data: [{ lastDownloaded: null, discovered: null, errors: 0 }],
    });
    expect(s.search).toEqual({
      status: 'ok',
      data: {
        startDate: '2026-11-25',
        endDate: '2026-12-22',
        days: [{ date: '2026-12-20', clicks: 0, impressions: 3, position: 41.3 }],
        queries: [],
        pages: [],
      },
    });
    expect(s.visits).toMatchObject({
      status: 'ok',
      data: { startDate: '2026-12-16', days: [{ visits: 2, pageviews: 5 }] },
    });
  });

  it('si falla una fuente, las demás siguen y el motivo se entiende', async () => {
    const s = await collect(SITE, { gscServiceAccount, ...cloudflare }, now, async (url, init) => {
      if (url.startsWith('https://api.cloudflare.com/')) {
        return json({ data: null, errors: [{ message: 'unknown field "requestHost"' }] });
      }
      if (url.endsWith('/sitemaps')) return json({ error: { message: 'Forbidden' } }, 403);
      return google(url, init);
    });
    expect(s.search.status).toBe('ok');
    expect(s.sitemaps).toMatchObject({
      status: 'error',
      reason: expect.stringContaining('Usuarios y permisos'),
    });
    expect(s.visits).toMatchObject({
      status: 'error',
      reason: expect.stringContaining('requestHost'),
    });
  });

  it('un secreto mal pegado da un error claro que no enseña su contenido', async () => {
    for (const bad of [
      'MI-CLAVE-SECRETA',
      '{"client_email":"a@b","private_key":"MI-CLAVE-SECRETA"}',
    ]) {
      const s = await collect(SITE, { gscServiceAccount: bad }, now, http);
      expect(s.search.status).toBe('error');
      expect(JSON.stringify(s)).toContain('GSC_SERVICE_ACCOUNT');
      expect(JSON.stringify(s)).not.toContain('MI-CLAVE-SECRETA');
    }
  });

  it('páginas descubiertas: suma si Google lo leyó; null si no', () => {
    const contents = [
      { type: 'web', submitted: '27' },
      { type: 'image', submitted: 3 },
    ];
    expect(
      toEntry({ path: 'x', lastDownloaded: '2026-12-21T00:00:00Z', contents }).discovered,
    ).toBe(30);
    expect(toEntry({ path: 'x', contents }).discovered).toBeNull();
    expect(toEntry({ path: 'x', lastDownloaded: '2026-12-21T00:00:00Z' }).discovered).toBeNull();
  });

  it('la consulta a Cloudflare rechaza valores con formato raro', () => {
    const range = { startDate: '2026-12-16', endDate: '2026-12-22' };
    expect(() => buildQuery('x"}){', 'a.dev', range)).toThrow(/CLOUDFLARE_ACCOUNT_ID/);
    expect(() => buildQuery('a'.repeat(32), 'a.dev"', range)).toThrow(/Dominio/);
  });
});

describe('almacén', () => {
  const dir = () => mkdtempSync(join(tmpdir(), 'dashboard-'));

  it('repetir la recogida con un fallo no borra los datos buenos del mismo día', () => {
    const d = dir();
    saveSnapshot(d, withSitemaps('2026-12-23', entry()));
    saveSnapshot(d, snap('2026-12-23', { sitemaps: { status: 'error', reason: 'HTTP 500' } }));
    expect(loadSnapshots(d)).toHaveLength(1);
    expect(loadSnapshots(d)[0]?.sitemaps.status).toBe('ok');
  });

  it('nunca mezcla datos simulados con reales', () => {
    const d = dir();
    saveSnapshot(d, snap('2026-12-22'));
    expect(() => saveSnapshot(d, snap('2026-12-23', { simulated: true }))).toThrow(/SIMULADOS/);
  });
});
