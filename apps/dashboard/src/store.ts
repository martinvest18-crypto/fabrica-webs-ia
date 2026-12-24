/** Un archivo JSON por día. Los datos simulados y los reales nunca se mezclan. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Block, Snapshot } from './types.ts';

export function loadSnapshots(dir: string): Snapshot[] {
  if (!existsSync(dir)) return [];
  const list = readdirSync(dir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Snapshot);
  if (new Set(list.map((s) => s.simulated)).size > 1) {
    throw new Error(`En ${dir} hay datos SIMULADOS mezclados con datos reales. Sepáralos.`);
  }
  return list;
}

/** Si se repite la recogida el mismo día, un fallo no borra lo que ya se había conseguido. */
const keep = <T>(next: Block<T>, prev: Block<T> | undefined): Block<T> =>
  next.status !== 'ok' && prev?.status === 'ok' ? prev : next;

export function saveSnapshot(dir: string, next: Snapshot): Snapshot {
  const prev = loadSnapshots(dir);
  if (prev.some((s) => s.simulated !== next.simulated)) {
    throw new Error(`No se pueden mezclar datos SIMULADOS y reales en ${dir}.`);
  }
  const same = prev.find((s) => s.date === next.date);
  const merged: Snapshot = {
    ...next,
    sitemaps: keep(next.sitemaps, same?.sitemaps),
    search: keep(next.search, same?.search),
    visits: keep(next.visits, same?.visits),
  };
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${next.date}.json`), `${JSON.stringify(merged, null, 2)}\n`);
  return merged;
}
