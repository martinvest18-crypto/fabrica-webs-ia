import type { SitemapEntry, Snapshot } from '../src/types.ts';

export const SITE = 'https://fabrica-webs-ia.pages.dev';

export const entry = (over: Partial<SitemapEntry> = {}): SitemapEntry => ({
  path: `${SITE}/sitemap.xml`,
  lastSubmitted: '2026-12-20T00:10:00.000Z',
  lastDownloaded: '2026-12-21T04:00:00.000Z',
  isPending: false,
  errors: 0,
  warnings: 0,
  discovered: 27,
  ...over,
});

export const unread = (over: Partial<SitemapEntry> = {}) =>
  entry({ lastDownloaded: null, isPending: true, discovered: null, ...over });

const off = { status: 'sin-conectar', reason: 'Falta configurar.' } as const;

export const snap = (date: string, over: Partial<Snapshot> = {}): Snapshot => ({
  date,
  collectedAt: `${date}T07:23:00.000Z`,
  simulated: false,
  sitemaps: off,
  search: off,
  visits: off,
  ...over,
});

export const withSitemaps = (date: string, ...data: SitemapEntry[]) =>
  snap(date, { sitemaps: { status: 'ok', data } });
