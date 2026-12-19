import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CATEGORIES, isCategoryId, validateOpenCategories } from './categories.ts';

export const STATUSES = ['NEEDS_REVIEW', 'READY'] as const;
export type Status = (typeof STATUSES)[number];

export type ParamSpec =
  | { type: 'enum'; values: string[] }
  | { type: 'number'; min: number; max: number; unit?: string }
  | { type: 'string' };

export interface ToolFile {
  id: string;
  category: string;
  title: string;
  /** true si sus presets dependen de datos de terceros: entonces cada preset necesita fuente. */
  needsSource: boolean;
  /** Parámetros que acepta la herramienta; cada preset debe darlos todos. */
  params: Record<string, ParamSpec>;
}

export interface PresetFile {
  slug: string;
  tool: string;
  title: string;
  description: string;
  intro: string;
  params: Record<string, unknown>;
  /** Ids de factory/sources/. */
  sources: string[];
  status: Status;
}

export interface SourceFile {
  id: string;
  title: string;
  publisher: string;
  url: string;
  /** Fecha de consulta, AAAA-MM-DD. */
  retrievedAt: string;
  /** Extracto literal de la fuente. */
  quote: string;
}

export interface Factory {
  config: { openCategories: string[] };
  tools: ToolFile[];
  presets: PresetFile[];
  sources: SourceFile[];
}

/** Error con mensaje claro para el usuario. */
export class FactoryError extends Error {}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED = new Set<string>([...CATEGORIES.map((c) => c.id), 'sitemap', 'robots', '404']);
export const LIMITS = { title: [10, 60], description: [50, 160], quote: 20 } as const;

/** Normaliza para detectar duplicados: minúsculas, sin tildes, espacios simples. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Sube desde `start` hasta la carpeta que contiene pnpm-workspace.yaml. */
export function findRoot(start: string): string {
  let dir = start;
  while (!existsSync(join(dir, 'pnpm-workspace.yaml'))) {
    const parent = dirname(dir);
    if (parent === dir)
      throw new FactoryError(`No se encuentra la raíz del proyecto desde ${start}`);
    dir = parent;
  }
  return dir;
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
    .sort()
    .map((f) => join(dir, f));
}

const dirOf = (root: string, kind: 'tools' | 'presets' | 'sources') => join(root, 'factory', kind);

export function loadFactory(root: string): Factory {
  return {
    config: readJson(join(root, 'factory', 'config.json')),
    tools: jsonFiles(dirOf(root, 'tools')).map((f) => readJson<ToolFile>(f)),
    presets: jsonFiles(dirOf(root, 'presets')).map((f) => readJson<PresetFile>(f)),
    sources: jsonFiles(dirOf(root, 'sources')).map((f) => readJson<SourceFile>(f)),
  };
}

function write(file: string, data: unknown): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx' });
}

function checkSlug(value: string, what: string): void {
  if (!SLUG.test(value))
    throw new FactoryError(`${what} "${value}" no válido: usa minúsculas, números y guiones.`);
  if (RESERVED.has(value)) throw new FactoryError(`${what} "${value}" está reservado.`);
}

// ---------- Generadores ----------

export function createTool(
  root: string,
  input: { id: string; category: string; title: string; needsSource?: boolean },
): string {
  const { id, category, title } = input;
  checkSlug(id, 'Id');
  if (!title.trim()) throw new FactoryError('Falta el título (--title).');
  if (!isCategoryId(category)) throw new FactoryError(`Categoría "${category}" desconocida.`);
  const f = loadFactory(root);
  if (!f.config.openCategories.includes(category))
    throw new FactoryError(
      `La categoría "${category}" aún no está abierta (ver factory/config.json).`,
    );
  if (f.tools.some((t) => t.id === id)) throw new FactoryError(`Ya existe la herramienta "${id}".`);
  const dup = f.tools.find((t) => normalize(t.title) === normalize(title));
  if (dup)
    throw new FactoryError(`Título duplicado: "${title}" ya lo usa la herramienta "${dup.id}".`);
  const file = join(dirOf(root, 'tools'), `${id}.json`);
  const tool: ToolFile = {
    id,
    category,
    title: title.trim(),
    needsSource: input.needsSource ?? false,
    params: {},
  };
  write(file, tool);
  return file;
}

export function createPreset(
  root: string,
  input: { tool: string; slug: string; title: string; description?: string },
): string {
  const { tool, slug, title } = input;
  checkSlug(slug, 'Slug');
  if (!title.trim()) throw new FactoryError('Falta el título (--title).');
  const f = loadFactory(root);
  if (!f.tools.some((t) => t.id === tool))
    throw new FactoryError(`No existe la herramienta "${tool}". Créala antes con pnpm new:tool.`);
  const sameSlug = f.presets.find((p) => p.slug === slug);
  if (sameSlug)
    throw new FactoryError(
      `Slug duplicado: "${slug}" ya existe en la herramienta "${sameSlug.tool}".`,
    );
  const sameTitle = [...f.presets, ...f.tools].find((p) => normalize(p.title) === normalize(title));
  if (sameTitle) throw new FactoryError(`Título duplicado: "${title}" ya está en uso.`);
  const preset: PresetFile = {
    slug,
    tool,
    title: title.trim(),
    description: input.description?.trim() ?? '',
    intro: '',
    params: {},
    sources: [],
    status: 'NEEDS_REVIEW',
  };
  const file = join(dirOf(root, 'presets'), tool, `${slug}.json`);
  write(file, preset);
  return file;
}

export type PresetInput = Omit<PresetFile, 'sources' | 'status'> & {
  sources?: string[];
  status?: Status;
};

/**
 * Crea varios presets de golpe. Todo o nada: si el lote tiene un duplicado, una página clonada
 * o un preset READY incompleto, no se escribe ningún archivo.
 */
export function createPresets(root: string, list: PresetInput[]): string[] {
  const f = loadFactory(root);
  const batch: PresetFile[] = list.map((p) => ({
    slug: p.slug,
    tool: p.tool,
    title: p.title.trim(),
    description: p.description.trim(),
    intro: p.intro.trim(),
    params: p.params,
    sources: p.sources ?? [],
    status: p.status ?? 'NEEDS_REVIEW',
  }));
  for (const p of batch) checkSlug(p.slug, 'Slug');
  const errors = validateFactory({ ...f, presets: [...f.presets, ...batch] });
  if (errors.length)
    throw new FactoryError(`Lote rechazado, no se ha creado nada:\n  ${errors.join('\n  ')}`);
  return batch.map((p) => {
    const file = join(dirOf(root, 'presets'), p.tool, `${p.slug}.json`);
    write(file, p);
    return file;
  });
}

export function createSource(
  root: string,
  input: Omit<SourceFile, 'retrievedAt'> & { retrievedAt?: string },
): string {
  const source: SourceFile = {
    ...input,
    retrievedAt: input.retrievedAt ?? new Date().toISOString().slice(0, 10),
  };
  checkSlug(source.id, 'Id de fuente');
  const errors = sourceErrors(source);
  if (errors.length) throw new FactoryError(errors.join(' '));
  const f = loadFactory(root);
  if (f.sources.some((s) => s.id === source.id))
    throw new FactoryError(`Ya existe la fuente "${source.id}".`);
  const sameUrl = f.sources.find((s) => s.url === source.url);
  if (sameUrl) throw new FactoryError(`La URL ya está registrada en la fuente "${sameUrl.id}".`);
  const file = join(dirOf(root, 'sources'), `${source.id}.json`);
  write(file, source);
  return file;
}

// ---------- Validación ----------

export function sourceErrors(s: SourceFile, today = new Date()): string[] {
  const e: string[] = [];
  const at = `Fuente "${s.id}":`;
  if (!s.title?.trim()) e.push(`${at} falta el título.`);
  if (!s.publisher?.trim()) e.push(`${at} falta quién la publica.`);
  if (!/^https:\/\/[^\s]+$/.test(s.url ?? '')) e.push(`${at} la URL debe empezar por https://.`);
  if ((s.quote?.trim().length ?? 0) < LIMITS.quote)
    e.push(`${at} el extracto literal debe tener al menos ${LIMITS.quote} caracteres.`);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s.retrievedAt ?? '')
    ? new Date(`${s.retrievedAt}T00:00:00Z`)
    : null;
  if (!date || Number.isNaN(date.getTime()))
    e.push(`${at} fecha de consulta no válida (AAAA-MM-DD).`);
  else if (date.getTime() > today.getTime())
    e.push(`${at} la fecha de consulta está en el futuro.`);
  return e;
}

function paramErrors(p: PresetFile, tool: ToolFile): string[] {
  const e: string[] = [];
  for (const key of Object.keys(p.params))
    if (!(key in tool.params)) e.push(`"${p.slug}": parámetro desconocido "${key}".`);
  for (const [key, spec] of Object.entries(tool.params)) {
    const v = p.params[key];
    if (v === undefined) e.push(`"${p.slug}": falta el parámetro "${key}".`);
    else if (spec.type === 'enum' && !spec.values.includes(String(v)))
      e.push(`"${p.slug}": "${key}" debe ser uno de ${spec.values.join(', ')}.`);
    else if (spec.type === 'number' && (typeof v !== 'number' || v < spec.min || v > spec.max))
      e.push(`"${p.slug}": "${key}" debe ser un número entre ${spec.min} y ${spec.max}.`);
    else if (spec.type === 'string' && (typeof v !== 'string' || !v.trim()))
      e.push(`"${p.slug}": "${key}" debe ser un texto.`);
  }
  return e;
}

/** Errores que impiden publicar un preset. Vacío = publicable (si está READY). */
export function presetErrors(p: PresetFile, f: Factory): string[] {
  const e: string[] = [];
  const tool = f.tools.find((t) => t.id === p.tool);
  if (!tool) return [`"${p.slug}": la herramienta "${p.tool}" no existe.`];
  for (const id of p.sources) {
    const s = f.sources.find((x) => x.id === id);
    if (!s) e.push(`"${p.slug}": la fuente "${id}" no existe en factory/sources/.`);
    else e.push(...sourceErrors(s));
  }
  if (p.status !== 'READY') return e;
  if (tool.needsSource && p.sources.length === 0)
    e.push(`"${p.slug}": sin fuente oficial no puede estar READY (déjalo en NEEDS_REVIEW).`);
  if (Object.keys(p.params).length === 0 && Object.keys(tool.params).length > 0)
    e.push(`"${p.slug}": está READY sin parámetros: sería una página clonada.`);
  e.push(...paramErrors(p, tool));
  const [tMin, tMax] = LIMITS.title;
  const [dMin, dMax] = LIMITS.description;
  if (p.title.length < tMin || p.title.length > tMax)
    e.push(`"${p.slug}": el título debe tener entre ${tMin} y ${tMax} caracteres.`);
  if (p.description.length < dMin || p.description.length > dMax)
    e.push(`"${p.slug}": la descripción debe tener entre ${dMin} y ${dMax} caracteres.`);
  if (!p.intro.trim()) e.push(`"${p.slug}": falta el texto de introducción (intro).`);
  return e;
}

/** Presets que se publican: READY y sin errores. */
export function publishablePresets(f: Factory): PresetFile[] {
  return f.presets.filter((p) => p.status === 'READY' && presetErrors(p, f).length === 0);
}

/** Comprueba todo factory/. Devuelve la lista de errores (vacía = OK). */
export function validateFactory(f: Factory): string[] {
  const errors = [...validateOpenCategories(f.config.openCategories)];
  const open = new Set(f.config.openCategories);
  const seen = new Map<string, string>();
  const unique = (kind: string, value: string, owner: string) => {
    const key = `${kind}:${normalize(value)}`;
    const other = seen.get(key);
    if (other) errors.push(`${kind} duplicado "${value}" en "${owner}" y "${other}".`);
    else seen.set(key, owner);
  };
  for (const t of f.tools) {
    if (!SLUG.test(t.id) || RESERVED.has(t.id))
      errors.push(`Id de herramienta no válido: "${t.id}".`);
    unique('Id', t.id, t.id);
    unique('Título', t.title, t.id);
    if (!open.has(t.category))
      errors.push(`"${t.id}" usa la categoría no abierta "${t.category}".`);
  }
  for (const s of f.sources) {
    unique('Fuente', s.id, s.id);
    unique('URL', s.url, s.id);
    errors.push(...sourceErrors(s));
  }
  const paramsSeen = new Map<string, string>();
  for (const p of f.presets) {
    if (!SLUG.test(p.slug) || RESERVED.has(p.slug)) errors.push(`Slug no válido: "${p.slug}".`);
    if (!STATUSES.includes(p.status))
      errors.push(`Estado no válido en "${p.slug}": "${p.status}".`);
    unique('Slug', p.slug, p.slug);
    unique('Título', p.title, p.slug);
    if (p.description) unique('Descripción', p.description, p.slug);
    errors.push(...presetErrors(p, f));
    if (Object.keys(p.params).length > 0) {
      const key = `${p.tool}:${JSON.stringify(p.params, Object.keys(p.params).sort())}`;
      const other = paramsSeen.get(key);
      if (other)
        errors.push(`"${p.slug}" tiene los mismos parámetros que "${other}": página clonada.`);
      else paramsSeen.set(key, p.slug);
    }
  }
  return [...new Set(errors)];
}
