/** Datos que guarda cada recogida diaria. Regla: lo que no se sabe es null o "sin datos", nunca 0. */

/** Resultado de una fuente: con datos, sin conectar (faltan credenciales) o con error. */
export type Block<T> =
  | { status: 'ok'; data: T }
  | { status: 'sin-conectar'; reason: string }
  | { status: 'error'; reason: string };

export interface SitemapEntry {
  path: string;
  lastSubmitted: string | null;
  /** Última lectura: solo existe si Google ha podido descargarlo. */
  lastDownloaded: string | null;
  isPending: boolean;
  errors: number | null;
  warnings: number | null;
  /** Páginas descubiertas (contents[].submitted): solo si Google lo ha leído. */
  discovered: number | null;
}

export interface SearchDay {
  date: string;
  clicks: number;
  impressions: number;
  position: number;
}

export interface SearchRow {
  key: string;
  clicks: number;
  impressions: number;
  position: number;
}

export interface SearchData {
  startDate: string;
  endDate: string;
  /** Google omite los días sin datos: aquí tampoco aparecen (no se rellenan con ceros). */
  days: SearchDay[];
  queries: SearchRow[];
  pages: SearchRow[];
}

export interface VisitsDay {
  date: string;
  visits: number;
  pageviews: number;
}

export interface VisitsData {
  startDate: string;
  endDate: string;
  days: VisitsDay[];
  pages: { path: string; visits: number; pageviews: number }[];
}

export interface Snapshot {
  /** Día UTC de la recogida (AAAA-MM-DD); también es el nombre del archivo. */
  date: string;
  collectedAt: string;
  /** true = datos de prueba inventados: el dashboard los marca como SIMULADO. */
  simulated: boolean;
  sitemaps: Block<SitemapEntry[]>;
  search: Block<SearchData>;
  visits: Block<VisitsData>;
}
