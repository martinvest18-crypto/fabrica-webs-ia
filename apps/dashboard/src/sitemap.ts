/** Estado del sitemap en Search Console y alerta si el problema dura demasiado. */
import { DAY_MS } from './dates.ts';
import type { SitemapEntry, Snapshot } from './types.ts';

/** Días con problema a partir de los cuales salta la alerta (más de 4). */
export const ALERT_DAYS = 4;

export type SitemapState = 'correcto' | 'pendiente' | 'con-errores' | 'sin-leer';

/** De mejor a peor: si el mismo sitemap se ha enviado varias veces, cuenta el mejor. */
const ORDER: SitemapState[] = ['correcto', 'pendiente', 'con-errores', 'sin-leer'];

/**
 * La API no da el texto "No se ha podido obtener" de Search Console. Se deduce de que falte la
 * última lectura, que según la ayuda de Google solo existe si pudo descargar el sitemap.
 */
export function entryState(e: SitemapEntry): SitemapState {
  if ((e.errors ?? 0) > 0) return 'con-errores';
  if (!e.lastDownloaded) return 'sin-leer';
  return e.isPending ? 'pendiente' : 'correcto';
}

const isProblem = (s: SitemapState) => s === 'con-errores' || s === 'sin-leer';

export interface SitemapStatus {
  /** URL sin parámetros: sitemap.xml y sitemap.xml?v=2 son el mismo sitemap. */
  url: string;
  state: SitemapState;
  /** El envío con mejor estado; de él salen la última lectura y las páginas descubiertas. */
  best: SitemapEntry;
  entries: SitemapEntry[];
  /** Desde cuándo hay problema, sin interrupción; null si no lo hay. */
  problemSince: string | null;
  problemDays: number | null;
  alert: boolean;
}

const baseUrl = (path: string) => path.replace(/[?#].*$/, '');

function bestOf(entries: SitemapEntry[]): SitemapEntry | undefined {
  return [...entries].sort((a, b) => {
    const byState = ORDER.indexOf(entryState(a)) - ORDER.indexOf(entryState(b));
    return byState || (b.lastSubmitted ?? '').localeCompare(a.lastSubmitted ?? '');
  })[0];
}

/** Inicio del problema actual, recorriendo las recogidas de la más antigua a la más reciente. */
function findProblemStart(url: string, snapshots: Snapshot[]): number | null {
  let since: number | null = null;
  let healthyAt = Number.NEGATIVE_INFINITY;
  for (const s of snapshots) {
    if (s.sitemaps.status !== 'ok') continue; // un día sin datos no demuestra que se arreglara
    const entries = s.sitemaps.data.filter((e) => baseUrl(e.path) === url);
    const best = bestOf(entries);
    if (!best) continue;
    const seen = Date.parse(s.collectedAt);
    if (!isProblem(entryState(best))) {
      since = null;
      healthyAt = seen;
      continue;
    }
    // Si Google nunca lo ha leído, el problema viene de cuando se envió, no de la primera recogida.
    const submitted = entries
      .filter((e) => entryState(e) === 'sin-leer' && e.lastSubmitted)
      .map((e) => Date.parse(e.lastSubmitted as string))
      .filter((t) => t > healthyAt);
    since = Math.min(since ?? seen, seen, ...submitted);
  }
  return since;
}

/** Estado de cada sitemap según la última recogida con datos. Lista vacía = no hay ninguno enviado. */
export function sitemapStatuses(snapshots: Snapshot[], now: Date): SitemapStatus[] | null {
  const ordered = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const latest = ordered.findLast((s) => s.sitemaps.status === 'ok');
  if (latest?.sitemaps.status !== 'ok') return null;
  const all = latest.sitemaps.data;
  return [...new Set(all.map((e) => baseUrl(e.path)))].flatMap((url) => {
    const entries = all.filter((e) => baseUrl(e.path) === url);
    const best = bestOf(entries);
    if (!best) return [];
    const start = findProblemStart(url, ordered);
    const elapsed = start === null ? null : now.getTime() - start;
    return {
      url,
      state: entryState(best),
      best,
      entries,
      problemSince: start === null ? null : new Date(start).toISOString(),
      problemDays: elapsed === null ? null : Math.floor(elapsed / DAY_MS),
      alert: elapsed !== null && elapsed > ALERT_DAYS * DAY_MS,
    };
  });
}
