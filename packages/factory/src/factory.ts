import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isCategoryId, validateOpenCategories } from './categories.ts';

export const STATUSES = ['NEEDS_REVIEW', 'READY'] as const;
export type Status = (typeof STATUSES)[number];

export interface ToolFile {
  id: string;
  category: string;
  title: string;
}

export interface PresetFile {
  slug: string;
  tool: string;
  title: string;
  /** Parámetros que cambian de verdad el resultado (formato, medida, plataforma, país…). */
  params: Record<string, unknown>;
  /** Ids de fuentes en factory/sources/. Sin fuente → NEEDS_REVIEW. */
  sources: string[];
  status: Status;
}

/** Error con mensaje claro para el usuario. */
export class FactoryError extends Error {}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Normaliza para detectar duplicados: minúsculas, sin tildes, espacios simples. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function readJson<T>(file: string): T {
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch (e) {
    throw new FactoryError(`No se puede leer ${file}: ${(e as Error).message}`);
  }
}

function jsonFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.json'))
    .map((f) => join(dir, f));
}

export function readConfig(root: string): { openCategories: string[] } {
  return readJson(join(root, 'factory', 'config.json'));
}

export function readTools(root: string): ToolFile[] {
  return jsonFiles(join(root, 'factory', 'tools')).map((f) => readJson<ToolFile>(f));
}

export function readPresets(root: string): PresetFile[] {
  return jsonFiles(join(root, 'factory', 'presets')).map((f) => readJson<PresetFile>(f));
}

function write(file: string, data: unknown): void {
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx' });
}

export function createTool(root: string, input: ToolFile): string {
  const { id, category, title } = input;
  if (!SLUG.test(id))
    throw new FactoryError(`Id "${id}" no válido: usa minúsculas, números y guiones.`);
  if (!title.trim()) throw new FactoryError('Falta el título (--title).');
  if (!isCategoryId(category)) throw new FactoryError(`Categoría "${category}" desconocida.`);
  if (!readConfig(root).openCategories.includes(category))
    throw new FactoryError(
      `La categoría "${category}" aún no está abierta (ver factory/config.json).`,
    );
  const tools = readTools(root);
  if (tools.some((t) => t.id === id)) throw new FactoryError(`Ya existe la herramienta "${id}".`);
  const dup = tools.find((t) => normalize(t.title) === normalize(title));
  if (dup)
    throw new FactoryError(`Título duplicado: "${title}" ya lo usa la herramienta "${dup.id}".`);
  const dir = join(root, 'factory', 'tools');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${id}.json`);
  write(file, { id, category, title: title.trim() } satisfies ToolFile);
  return file;
}

export function createPreset(
  root: string,
  input: { tool: string; slug: string; title: string },
): string {
  const { tool, slug, title } = input;
  if (!SLUG.test(slug))
    throw new FactoryError(`Slug "${slug}" no válido: usa minúsculas, números y guiones.`);
  if (!title.trim()) throw new FactoryError('Falta el título (--title).');
  if (!readTools(root).some((t) => t.id === tool))
    throw new FactoryError(`No existe la herramienta "${tool}". Créala antes con pnpm new:tool.`);
  const presets = readPresets(root);
  const sameSlug = presets.find((p) => p.slug === slug);
  if (sameSlug)
    throw new FactoryError(
      `Slug duplicado: "${slug}" ya existe en la herramienta "${sameSlug.tool}".`,
    );
  const sameTitle = presets.find((p) => normalize(p.title) === normalize(title));
  if (sameTitle)
    throw new FactoryError(`Título duplicado: "${title}" ya lo usa el preset "${sameTitle.slug}".`);
  const dir = join(root, 'factory', 'presets', tool);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${slug}.json`);
  const preset: PresetFile = {
    slug,
    tool,
    title: title.trim(),
    params: {},
    sources: [],
    status: 'NEEDS_REVIEW',
  };
  write(file, preset);
  return file;
}

/** Comprueba todo el contenido de factory/. Devuelve la lista de errores (vacía = OK). */
export function validateFactory(root: string): string[] {
  const errors = [...validateOpenCategories(readConfig(root).openCategories)];
  const open = new Set(readConfig(root).openCategories);
  const tools = readTools(root);
  const toolIds = new Set<string>();
  for (const t of tools) {
    if (toolIds.has(t.id)) errors.push(`Herramienta duplicada: "${t.id}".`);
    toolIds.add(t.id);
    if (!open.has(t.category))
      errors.push(`"${t.id}" usa la categoría no abierta "${t.category}".`);
  }
  const slugs = new Set<string>();
  const titles = new Map<string, string>();
  const paramsByTool = new Map<string, string>();
  for (const t of tools) titles.set(normalize(t.title), t.id);
  for (const p of readPresets(root)) {
    if (!SLUG.test(p.slug)) errors.push(`Slug no válido: "${p.slug}".`);
    if (slugs.has(p.slug)) errors.push(`Slug duplicado: "${p.slug}".`);
    slugs.add(p.slug);
    const t = normalize(p.title);
    if (titles.has(t))
      errors.push(`Título duplicado: "${p.title}" (también en "${titles.get(t)}").`);
    titles.set(t, p.slug);
    if (!toolIds.has(p.tool))
      errors.push(`El preset "${p.slug}" apunta a la herramienta inexistente "${p.tool}".`);
    if (!STATUSES.includes(p.status))
      errors.push(`Estado no válido en "${p.slug}": "${p.status}".`);
    if (p.status === 'READY' && Object.keys(p.params).length === 0)
      errors.push(`"${p.slug}" está READY pero no tiene parámetros: sería una página clonada.`);
    if (Object.keys(p.params).length > 0) {
      const key = `${p.tool}:${JSON.stringify(p.params, Object.keys(p.params).sort())}`;
      const other = paramsByTool.get(key);
      if (other)
        errors.push(`"${p.slug}" tiene los mismos parámetros que "${other}": página clonada.`);
      paramsByTool.set(key, p.slug);
    }
  }
  return errors;
}
