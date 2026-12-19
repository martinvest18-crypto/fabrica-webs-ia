import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateOpenCategories } from '../src/categories.ts';
import { createPreset, createTool, readPresets, validateFactory } from '../src/factory.ts';

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'factory-'));
  mkdirSync(join(root, 'factory'));
  writeFileSync(join(root, 'factory', 'config.json'), '{"openCategories":["imagenes"]}');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const tool = { id: 'comprimir-imagen', category: 'imagenes', title: 'Comprimir imagen' };

describe('generadores', () => {
  it('crea herramienta y preset en NEEDS_REVIEW', () => {
    createTool(root, tool);
    const file = createPreset(root, {
      tool: tool.id,
      slug: 'comprimir-a-100-kb',
      title: 'Comprimir a 100 KB',
    });
    const preset = JSON.parse(readFileSync(file, 'utf8'));
    expect(preset.status).toBe('NEEDS_REVIEW');
    expect(validateFactory(root)).toEqual([]);
  });

  it('rechaza herramientas duplicadas (id y título sin tildes/mayúsculas)', () => {
    createTool(root, tool);
    expect(() => createTool(root, tool)).toThrow(/Ya existe/);
    expect(() => createTool(root, { ...tool, id: 'otra', title: 'COMPRIMIR  IMÁGEN' })).toThrow(
      /duplicado/,
    );
  });

  it('rechaza presets duplicados por slug y por título', () => {
    createTool(root, tool);
    createPreset(root, { tool: tool.id, slug: 'a-100-kb', title: 'Comprimir a 100 KB' });
    expect(() => createPreset(root, { tool: tool.id, slug: 'a-100-kb', title: 'Otro' })).toThrow(
      /Slug duplicado/,
    );
    expect(() =>
      createPreset(root, { tool: tool.id, slug: 'b', title: 'comprimir a 100 kb' }),
    ).toThrow(/Título duplicado/);
    expect(readPresets(root)).toHaveLength(1);
  });

  it('rechaza categorías no abiertas, ids no válidos y herramientas inexistentes', () => {
    expect(() => createTool(root, { ...tool, category: 'pdf' })).toThrow(/no está abierta/);
    expect(() => createTool(root, { ...tool, id: 'Con Espacios' })).toThrow(/no válido/);
    expect(() => createPreset(root, { tool: 'no-existe', slug: 'x', title: 'X' })).toThrow(
      /No existe/,
    );
  });
});

describe('validación de factory/', () => {
  it('detecta presets con los mismos parámetros (páginas clonadas)', () => {
    createTool(root, tool);
    for (const slug of ['a', 'b']) {
      const file = createPreset(root, { tool: tool.id, slug, title: `Preset ${slug}` });
      const p = JSON.parse(readFileSync(file, 'utf8'));
      writeFileSync(file, JSON.stringify({ ...p, params: { maxKB: 100 } }));
    }
    expect(validateFactory(root).join()).toMatch(/página clonada/);
  });

  it('exige que las categorías se abran en orden', () => {
    expect(validateOpenCategories(['imagenes', 'pdf'])).toEqual([]);
    expect(validateOpenCategories(['imagenes', 'texto'])[0]).toMatch(/Orden/);
    expect(validateOpenCategories(['inventada'])[0]).toMatch(/desconocida/);
  });
});
