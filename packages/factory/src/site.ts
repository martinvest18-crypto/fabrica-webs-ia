/** Configuración del sitio y rutas públicas: una sola fuente para la web, el sitemap e IndexNow. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATEGORIES } from './categories.ts';
import { type Factory, type PresetFile, publishablePresets } from './factory.ts';

export interface SiteConfig {
  siteUrl: string;
  siteName: string;
  indexNow: { key: string; endpoint: string };
  /** Valor "content" de la etiqueta de verificación de Search Console (vacío = sin etiqueta). */
  googleSiteVerification: string;
}

export function loadSite(root: string): SiteConfig {
  return JSON.parse(readFileSync(join(root, 'factory', 'site.json'), 'utf8'));
}

export function categoryOf(f: Factory, toolId: string): string | undefined {
  return f.tools.find((t) => t.id === toolId)?.category;
}

export const categoryPath = (id: string) => `/${id}/`;
export const presetPath = (f: Factory, p: Pick<PresetFile, 'tool' | 'slug'>) =>
  `/${categoryOf(f, p.tool)}/${p.slug}/`;

/** Categorías con al menos un preset publicado, en el orden obligatorio. */
export function publishedCategories(f: Factory) {
  const pub = publishablePresets(f);
  return CATEGORIES.filter((c) => pub.some((p) => categoryOf(f, p.tool) === c.id));
}

/** Todas las rutas indexables (las mismas que van al sitemap). */
export function indexablePaths(f: Factory): string[] {
  return [
    '/',
    ...publishedCategories(f).map((c) => categoryPath(c.id)),
    ...publishablePresets(f).map((p) => presetPath(f, p)),
  ];
}

/**
 * Rutas que hay que avisar a IndexNow tras un despliegue, a partir de los archivos cambiados.
 * Cambios en plantillas o motor → todas. Cambios en presets → esos presets, su categoría y la portada.
 */
export function changedPaths(f: Factory, changedFiles: string[]): string[] {
  const global = /^(apps\/web\/|packages\/|factory\/(tools\/|site\.json|config\.json))/;
  if (changedFiles.some((file) => global.test(file))) return indexablePaths(f);
  const out = new Set<string>();
  for (const file of changedFiles) {
    const m = /^factory\/presets\/([^/]+)\/([^/]+)\.json$/.exec(file);
    if (!m?.[1] || !m[2]) continue;
    const category = categoryOf(f, m[1]);
    if (!category) continue;
    // También las borradas o despublicadas: IndexNow sirve para avisar de que ya no existen.
    out.add(`/${category}/${m[2]}/`);
    out.add(categoryPath(category));
    out.add('/');
  }
  return [...out];
}
