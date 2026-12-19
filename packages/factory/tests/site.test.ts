import { describe, expect, it } from 'vitest';
import type { Factory, PresetFile } from '../src/factory.ts';
import { changedPaths, indexablePaths } from '../src/site.ts';

const preset = (slug: string, status: PresetFile['status'] = 'READY'): PresetFile => ({
  slug,
  tool: 'girar-imagen',
  title: `Girar ${slug} de ejemplo`,
  description: `Descripción de ejemplo suficientemente larga para el preset ${slug}, en español.`,
  intro: 'Intro.',
  params: { op: slug },
  sources: [],
  status,
});
const f: Factory = {
  config: { openCategories: ['imagenes'] },
  tools: [
    {
      id: 'girar-imagen',
      category: 'imagenes',
      title: 'Girar imagen',
      needsSource: false,
      params: { op: { type: 'string' } },
    },
  ],
  presets: [preset('derecha'), preset('izquierda'), preset('borrador', 'NEEDS_REVIEW')],
  sources: [],
};

describe('rutas públicas', () => {
  it('solo incluye portada, categorías con presets y presets publicables', () => {
    expect(indexablePaths(f)).toEqual([
      '/',
      '/imagenes/',
      '/imagenes/derecha/',
      '/imagenes/izquierda/',
    ]);
  });

  it('un cambio de plantilla avisa de todas las páginas', () => {
    expect(changedPaths(f, ['apps/web/src/layouts/Base.astro'])).toEqual(indexablePaths(f));
  });

  it('un preset cambiado avisa de él, su categoría y la portada', () => {
    expect(changedPaths(f, ['factory/presets/girar-imagen/derecha.json']).sort()).toEqual([
      '/',
      '/imagenes/',
      '/imagenes/derecha/',
    ]);
  });

  it('documentación o tests no avisan de nada', () => {
    expect(changedPaths(f, ['docs/PROGRESS.md', 'README.md'])).toEqual([]);
  });
});
