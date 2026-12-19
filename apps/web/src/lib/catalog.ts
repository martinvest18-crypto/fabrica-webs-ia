/** Datos de la web, leídos de factory/ en el build. Solo se publican presets READY y sin errores. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CATEGORIES,
  findRoot,
  loadFactory,
  type PresetFile,
  publishablePresets,
  type ToolFile,
} from '@fabrica/factory';

const root = findRoot(process.cwd());
const factory = loadFactory(root);

export const site: { siteUrl: string; siteName: string } = JSON.parse(
  readFileSync(join(root, 'factory', 'site.json'), 'utf8'),
);
export const presets: PresetFile[] = publishablePresets(factory);

export function toolOf(p: PresetFile): ToolFile {
  const tool = factory.tools.find((t) => t.id === p.tool);
  if (!tool) throw new Error(`Herramienta "${p.tool}" no encontrada`);
  return tool;
}

export const categories = CATEGORIES.filter((c) =>
  presets.some((p) => toolOf(p).category === c.id),
);
export const presetsIn = (category: string) =>
  presets.filter((p) => toolOf(p).category === category);
export const presetPath = (p: PresetFile) => `/${toolOf(p).category}/${p.slug}/`;
export const categoryPath = (id: string) => `/${id}/`;

/** Herramientas de una categoría con sus presets publicados, en orden de factory/tools. */
export function toolsIn(category: string): { tool: ToolFile; presets: PresetFile[] }[] {
  return factory.tools
    .filter((t) => t.category === category)
    .map((tool) => ({ tool, presets: sortPresets(presets.filter((p) => p.tool === tool.id)) }))
    .filter((g) => g.presets.length > 0);
}

/** Orden natural: por el primer parámetro numérico (50 KB, 100 KB… 1 MB); si no hay, por archivo. */
export function sortPresets(list: PresetFile[]): PresetFile[] {
  const key = (p: PresetFile) =>
    Object.values(p.params).find((v) => typeof v === 'number') as number | undefined;
  return [...list].sort((a, b) => (key(a) ?? 0) - (key(b) ?? 0));
}

/** Recorta un texto a `max` caracteres sin partir palabras. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
}

/** Todas las páginas indexables (las mismas que van al sitemap). */
export function indexablePaths(): string[] {
  return ['/', ...categories.map((c) => categoryPath(c.id)), ...presets.map(presetPath)];
}
