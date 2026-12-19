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

/** Todas las páginas indexables (las mismas que van al sitemap). */
export function indexablePaths(): string[] {
  return ['/', ...categories.map((c) => categoryPath(c.id)), ...presets.map(presetPath)];
}
