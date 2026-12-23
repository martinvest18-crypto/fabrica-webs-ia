/** De las recogidas a lo que se enseña. Un valor null significa "sin datos" y así se muestra. */
import { addDays, isoDay, lastDays } from './dates.ts';
import { ALERT_DAYS, type SitemapState, type SitemapStatus, sitemapStatuses } from './sitemap.ts';
import type { Block, SearchRow, Snapshot } from './types.ts';

export const SIN_DATOS = 'sin datos';
export const WINDOW = 28;

export interface Alert {
  level: 'critica' | 'aviso';
  title: string;
  detail: string;
}

export interface Series {
  id: string;
  title: string;
  points: { date: string; value: number | null }[];
}

export interface Tile {
  label: string;
  value: string | null;
  note: string;
}

export interface Table {
  title: string;
  period: string | null;
  columns: string[];
  rows: string[][];
  /** Por qué no hay filas, si no las hay. */
  empty: string;
}

export interface View {
  simulated: boolean;
  updatedAt: string | null;
  alerts: Alert[];
  sitemaps: SitemapStatus[] | null;
  sitemapNote: string;
  tiles: Tile[];
  series: Series[];
  tables: Table[];
}

const number = (n: number, digits = 0) =>
  new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: 'always',
  }).format(n);

const percent = (part: number, total: number) =>
  total === 0 ? '–' : `${number((part / total) * 100, 1)} %`;

export const formatDay = (day: string) =>
  new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));

export const formatMoment = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Madrid',
  }).format(new Date(iso));

export const STATE_LABEL: Record<SitemapState, string> = {
  correcto: 'Correcto',
  pendiente: 'Pendiente de procesar',
  'con-errores': 'Error: Google lo ha leído, pero tiene errores',
  'sin-leer': 'Error: Google todavía no ha podido leerlo',
};

type Source = 'sitemaps' | 'search' | 'visits';
const SOURCES: Record<Source, string> = {
  sitemaps: 'Sitemap (Search Console)',
  search: 'Búsqueda (Search Console)',
  visits: 'Visitas (Cloudflare)',
};

/** Datos de la recogida más reciente en la que esa fuente funcionó. */
function latestOk<S extends Source>(snaps: Snapshot[], source: S) {
  type Data = Snapshot[S] extends Block<infer T> ? T : never;
  const block = snaps.findLast((s) => s[source].status === 'ok')?.[source];
  return block?.status === 'ok' ? (block.data as Data) : null;
}

/** Une los días de todas las recogidas; si un día se repite, vale el dato más reciente. */
function mergeDays<T extends { date: string }>(lists: T[][]): Map<string, T> {
  return new Map(lists.flat().map((d) => [d.date, d]));
}

function whyEmpty(snaps: Snapshot[], source: Source): string {
  const last = snaps.at(-1)?.[source];
  if (!last) return 'Todavía no se ha hecho ninguna recogida.';
  if (last.status !== 'ok') return last.reason;
  return 'La conexión funciona, pero todavía no hay datos para este periodo.';
}

export function buildView(snapshots: Snapshot[], now: Date): View {
  const snaps = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const last = snaps.at(-1);
  const sitemaps = sitemapStatuses(snaps, now);

  const alerts: Alert[] = (sitemaps ?? [])
    .filter((s) => s.alert)
    .map((s) => ({
      level: 'critica',
      title: `El sitemap lleva más de ${ALERT_DAYS} días con error`,
      detail: `${s.url} · ${STATE_LABEL[s.state]}. Días con problema: ${s.problemDays}. Entra en Search Console → Sitemaps y avisa a Claude.`,
    }));
  for (const source of Object.keys(SOURCES) as Source[]) {
    const block = last?.[source];
    if (block?.status === 'error') {
      alerts.push({
        level: 'aviso',
        title: `Falló la última recogida: ${SOURCES[source]}`,
        detail: `${block.reason} Si hay datos anteriores, se muestran esos.`,
      });
    }
  }

  const window = lastDays(addDays(isoDay(now), -1), WINDOW);
  const searchDays = mergeDays(
    snaps.flatMap((s) => (s.search.status === 'ok' ? [s.search.data.days] : [])),
  );
  const visitDays = mergeDays(
    snaps.flatMap((s) => (s.visits.status === 'ok' ? [s.visits.data.days] : [])),
  );
  const search = window.flatMap((d) => searchDays.get(d) ?? []);
  const visits = window.flatMap((d) => visitDays.get(d) ?? []);
  const sum = <T>(list: T[], pick: (x: T) => number) => list.reduce((a, x) => a + pick(x), 0);
  const impressions = sum(search, (d) => d.impressions);
  const clicks = sum(search, (d) => d.clicks);
  const coverage = (n: number) => `${n} de ${WINDOW} días con datos`;
  const searchTile = (label: string, value: () => string): Tile => ({
    label,
    value: search.length ? value() : null,
    note: search.length ? coverage(search.length) : whyEmpty(snaps, 'search'),
  });
  const visitTile = (label: string, value: () => string): Tile => ({
    label,
    value: visits.length ? value() : null,
    note: visits.length ? coverage(visits.length) : whyEmpty(snaps, 'visits'),
  });

  const lastSearch = latestOk(snaps, 'search');
  const lastVisits = latestOk(snaps, 'visits');
  const period = (r: { startDate: string; endDate: string } | null) =>
    r ? `${formatDay(r.startDate)} – ${formatDay(r.endDate)}` : null;
  const searchTable = (title: string, first: string, rows: SearchRow[] | undefined): Table => ({
    title,
    period: period(lastSearch),
    columns: [first, 'Clics', 'Impresiones', 'CTR', 'Posición'],
    rows: (rows ?? [])
      .slice(0, 25)
      .map((r) => [
        r.key,
        number(r.clicks),
        number(r.impressions),
        percent(r.clicks, r.impressions),
        number(r.position, 1),
      ]),
    empty: whyEmpty(snaps, 'search'),
  });

  return {
    simulated: snaps.some((s) => s.simulated),
    updatedAt: last?.collectedAt ?? null,
    alerts,
    sitemaps,
    sitemapNote:
      sitemaps === null
        ? whyEmpty(snaps, 'sitemaps')
        : 'La conexión funciona, pero no hay ningún sitemap enviado en Search Console.',
    tiles: [
      searchTile('Clics en Google', () => number(clicks)),
      searchTile('Impresiones en Google', () => number(impressions)),
      searchTile('CTR', () => percent(clicks, impressions)),
      searchTile('Posición media', () =>
        impressions === 0
          ? '–'
          : number(sum(search, (d) => d.position * d.impressions) / impressions, 1),
      ),
      visitTile('Visitas', () => number(sum(visits, (d) => d.visits))),
      visitTile('Páginas vistas', () => number(sum(visits, (d) => d.pageviews))),
    ],
    series: [
      {
        id: 'impresiones',
        title: 'Impresiones en Google por día',
        points: window.map((d) => ({ date: d, value: searchDays.get(d)?.impressions ?? null })),
      },
      {
        id: 'clics',
        title: 'Clics en Google por día',
        points: window.map((d) => ({ date: d, value: searchDays.get(d)?.clicks ?? null })),
      },
      {
        id: 'visitas',
        title: 'Visitas por día (Cloudflare)',
        points: window.map((d) => ({ date: d, value: visitDays.get(d)?.visits ?? null })),
      },
    ],
    tables: [
      searchTable('Consultas en Google', 'Consulta', lastSearch?.queries),
      searchTable('Páginas en Google', 'Página', lastSearch?.pages),
      {
        title: 'Páginas más vistas (Cloudflare)',
        period: period(lastVisits),
        columns: ['Página', 'Páginas vistas', 'Visitas'],
        rows: (lastVisits?.pages ?? [])
          .slice(0, 25)
          .map((p) => [p.path, number(p.pageviews), number(p.visits)]),
        empty: whyEmpty(snaps, 'visits'),
      },
    ],
  };
}
