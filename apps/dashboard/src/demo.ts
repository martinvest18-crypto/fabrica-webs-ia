/** Datos de prueba, siempre los mismos y siempre marcados como simulados. */
import { addDays, isoDay, lastDays } from './dates.ts';
import type { SitemapEntry, Snapshot } from './types.ts';

/** Número "aleatorio" repetible a partir de un texto. */
function noise(seed: string): number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

/** Diez recogidas, con un sitemap que Google lleva seis días sin leer y un hueco de dos días. */
export function demoSnapshots(now: Date): Snapshot[] {
  const today = isoDay(now);
  const gap = [addDays(today, -12), addDays(today, -13)];
  const sent = addDays(today, -6);
  const unread: SitemapEntry = {
    path: 'https://ejemplo-simulado.invalid/sitemap.xml',
    lastSubmitted: `${sent}T06:00:00.000Z`,
    lastDownloaded: null,
    isPending: true,
    errors: 0,
    warnings: 0,
    discovered: null,
  };
  return lastDays(today, 10).map((date) => {
    const startDate = addDays(date, -28);
    const endDate = addDays(date, -1);
    const searchDays = lastDays(addDays(date, -3), 26).filter((d) => !gap.includes(d));
    const visitDays = lastDays(endDate, 7);
    const row = (key: string, scale: number) => {
      const impressions = Math.round(scale * (40 + 60 * noise(key)));
      return {
        key,
        impressions,
        clicks: Math.round(impressions * 0.06 * noise(`${key}c`)),
        position: 8 + 30 * noise(`${key}p`),
      };
    };
    return {
      date,
      collectedAt: `${date}T07:23:00.000Z`,
      simulated: true,
      sitemaps: {
        status: 'ok',
        // Antes de enviarlo, Search Console no lista ningún sitemap.
        data: date < sent ? [] : [unread],
      },
      search: {
        status: 'ok',
        data: {
          startDate,
          endDate,
          days: searchDays.map((d) => {
            const impressions = Math.round(20 + 60 * noise(d));
            const clicks = Math.round(impressions * 0.08 * noise(`${d}c`));
            return { date: d, impressions, clicks, position: 10 + 15 * noise(`${d}p`) };
          }),
          queries: [1, 2, 3, 4, 5].map((n) => row(`consulta simulada ${n}`, 6 - n)),
          pages: [1, 2, 3, 4].map((n) =>
            row(`https://ejemplo-simulado.invalid/pagina-${n}/`, 5 - n),
          ),
        },
      },
      visits: {
        status: 'ok',
        data: {
          startDate: addDays(date, -7),
          endDate,
          days: visitDays.map((d) => {
            const visits = Math.round(5 + 25 * noise(`${d}v`));
            return { date: d, visits, pageviews: visits + Math.round(20 * noise(`${d}w`)) };
          }),
          pages: [1, 2, 3].map((n) => ({
            path: `/pagina-simulada-${n}/`,
            visits: 40 - n * 9,
            pageviews: 70 - n * 12,
          })),
        },
      },
    };
  });
}
