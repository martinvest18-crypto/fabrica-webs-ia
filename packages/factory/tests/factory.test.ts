import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateOpenCategories } from '../src/categories.ts';
import {
  createPreset,
  createPresets,
  createSource,
  createTool,
  loadFactory,
  type PresetFile,
  publishablePresets,
  sourceErrors,
  validateFactory,
} from '../src/factory.ts';

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'factory-'));
  mkdirSync(join(root, 'factory'));
  writeFileSync(join(root, 'factory', 'config.json'), '{"openCategories":["imagenes"]}');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const tool = { id: 'foto-carnet', category: 'imagenes', title: 'Foto de carnet' };
const source = {
  id: 'boe-dni',
  title: 'Requisitos de la fotografía del DNI',
  publisher: 'Organismo oficial',
  url: 'https://example.org/dni',
  quote: 'La fotografía será en color, con fondo uniforme blanco y liso.',
  retrievedAt: '2026-12-01',
};

/** Crea herramienta con un parámetro y un preset completo; devuelve la ruta del preset. */
function setup(needsSource: boolean, patch: Partial<PresetFile> = {}): string {
  const toolFile = createTool(root, { ...tool, needsSource });
  const t = JSON.parse(readFileSync(toolFile, 'utf8'));
  writeFileSync(
    toolFile,
    JSON.stringify({ ...t, params: { widthMm: { type: 'number', min: 10, max: 100 } } }),
  );
  const file = createPreset(root, { tool: tool.id, slug: 'foto-dni', title: 'Foto para el DNI' });
  const p = JSON.parse(readFileSync(file, 'utf8'));
  const full: PresetFile = {
    ...p,
    description:
      'Prepara tu foto para el DNI con la medida correcta, directamente en tu navegador.',
    intro: 'Sube tu foto y la recortamos a la medida.',
    params: { widthMm: 26 },
    status: 'READY',
    ...patch,
  };
  writeFileSync(file, JSON.stringify(full));
  return file;
}

describe('generadores', () => {
  it('crea herramienta y preset en NEEDS_REVIEW', () => {
    createTool(root, tool);
    const file = createPreset(root, { tool: tool.id, slug: 'foto-dni', title: 'Foto para el DNI' });
    expect(JSON.parse(readFileSync(file, 'utf8')).status).toBe('NEEDS_REVIEW');
    expect(validateFactory(loadFactory(root))).toEqual([]);
  });

  it('rechaza duplicados (id, slug, título sin tildes ni mayúsculas)', () => {
    createTool(root, tool);
    expect(() => createTool(root, tool)).toThrow(/Ya existe/);
    expect(() => createTool(root, { ...tool, id: 'otra', title: 'FOTO DE  CÁRNET' })).toThrow(
      /duplicado/,
    );
    createPreset(root, { tool: tool.id, slug: 'a', title: 'Foto para el DNI' });
    expect(() => createPreset(root, { tool: tool.id, slug: 'a', title: 'Otro' })).toThrow(
      /Slug duplicado/,
    );
    expect(() =>
      createPreset(root, { tool: tool.id, slug: 'b', title: 'foto para el dni' }),
    ).toThrow(/Título duplicado/);
  });

  it('rechaza categorías no abiertas, slugs reservados y herramientas inexistentes', () => {
    expect(() => createTool(root, { ...tool, category: 'pdf' })).toThrow(/no está abierta/);
    expect(() => createTool(root, { ...tool, id: 'Con Espacios' })).toThrow(/no válido/);
    expect(() => createTool(root, { ...tool, id: 'imagenes' })).toThrow(/reservado/);
    expect(() => createPreset(root, { tool: 'no-existe', slug: 'x', title: 'X' })).toThrow(
      /No existe/,
    );
  });

  it('crea fuentes y rechaza duplicadas o incompletas', () => {
    createSource(root, source);
    expect(() => createSource(root, source)).toThrow(/Ya existe/);
    expect(() => createSource(root, { ...source, id: 'otra' })).toThrow(/URL ya está registrada/);
    expect(() =>
      createSource(root, { ...source, id: 'corta', url: 'https://x.org', quote: 'corto' }),
    ).toThrow(/extracto/);
  });
});

describe('fuentes y publicación', () => {
  it('sin fuente, un preset que la necesita no se publica', () => {
    setup(true);
    const f = loadFactory(root);
    expect(validateFactory(f).join()).toMatch(/sin fuente oficial/);
    expect(publishablePresets(f)).toEqual([]);
  });

  it('con fuente válida, el preset se publica', () => {
    createSource(root, source);
    setup(true, { sources: [source.id] });
    const f = loadFactory(root);
    expect(validateFactory(f)).toEqual([]);
    expect(publishablePresets(f).map((p) => p.slug)).toEqual(['foto-dni']);
  });

  it('en NEEDS_REVIEW no se publica aunque esté completo', () => {
    setup(false, { status: 'NEEDS_REVIEW' });
    const f = loadFactory(root);
    expect(validateFactory(f)).toEqual([]);
    expect(publishablePresets(f)).toEqual([]);
  });

  it('una fuente inexistente o mal formada bloquea', () => {
    setup(true, { sources: ['no-existe'] });
    expect(validateFactory(loadFactory(root)).join()).toMatch(/no existe en factory\/sources/);
    expect(sourceErrors({ ...source, url: 'http://x.org' }).join()).toMatch(/https/);
    expect(sourceErrors({ ...source, retrievedAt: '2999-01-01' }).join()).toMatch(/futuro/);
    expect(sourceErrors({ ...source, retrievedAt: '01/12/2026' }).join()).toMatch(/fecha/);
  });

  it('valida los parámetros contra la herramienta', () => {
    setup(false, { params: { widthMm: 500 } });
    expect(validateFactory(loadFactory(root)).join()).toMatch(/entre 10 y 100/);
  });

  it('exige título y descripción con longitud SEO', () => {
    setup(false, { description: 'Corta' });
    expect(validateFactory(loadFactory(root)).join()).toMatch(/descripción/);
  });

  it('detecta presets con los mismos parámetros (páginas clonadas)', () => {
    const file = setup(false);
    const p = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(
      join(root, 'factory', 'presets', tool.id, 'copia.json'),
      JSON.stringify({
        ...p,
        slug: 'copia',
        title: 'Otra foto distinta',
        description: `${p.description} Bis.`,
      }),
    );
    expect(validateFactory(loadFactory(root)).join()).toMatch(/página clonada/);
  });

  it('exige que las categorías se abran en orden', () => {
    expect(validateOpenCategories(['imagenes', 'pdf'])).toEqual([]);
    expect(validateOpenCategories(['imagenes', 'texto'])[0]).toMatch(/Orden/);
    expect(validateOpenCategories(['inventada'])[0]).toMatch(/desconocida/);
  });
});

describe('creación de presets por lotes', () => {
  const base = {
    tool: tool.id,
    description:
      'Prepara tu foto para el DNI con la medida correcta, directamente en tu navegador.',
    intro: 'Sube tu foto y la recortamos.',
    status: 'READY' as const,
  };
  const prepare = () => {
    const toolFile = createTool(root, tool);
    const t = JSON.parse(readFileSync(toolFile, 'utf8'));
    writeFileSync(
      toolFile,
      JSON.stringify({ ...t, params: { widthMm: { type: 'number', min: 10, max: 100 } } }),
    );
  };

  it('crea todo el lote si es válido', () => {
    prepare();
    createPresets(root, [
      { ...base, slug: 'a', title: 'Foto de 26 mm de ancho', params: { widthMm: 26 } },
      {
        ...base,
        slug: 'b',
        title: 'Foto de 35 mm de ancho',
        params: { widthMm: 35 },
        description: `${base.description} B`,
      },
    ]);
    expect(publishablePresets(loadFactory(root))).toHaveLength(2);
  });

  it('no escribe nada si un preset del lote es una copia de otro', () => {
    prepare();
    expect(() =>
      createPresets(root, [
        { ...base, slug: 'a', title: 'Foto de 26 mm de ancho', params: { widthMm: 26 } },
        {
          ...base,
          slug: 'b',
          title: 'Otra foto',
          params: { widthMm: 26 },
          description: `${base.description} B`,
        },
      ]),
    ).toThrow(/página clonada/);
    expect(loadFactory(root).presets).toEqual([]);
  });
});
