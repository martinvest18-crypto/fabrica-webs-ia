import { findRoot, loadFactory } from '@fabrica/factory';
import { describe, expect, it } from 'vitest';
import { TOOLS } from '../src/index.ts';

const factory = loadFactory(findRoot(import.meta.dirname));

describe('registro de herramientas', () => {
  it('cada herramienta de factory/tools tiene implementación y viceversa', () => {
    expect(Object.keys(TOOLS).sort()).toEqual(factory.tools.map((t) => t.id).sort());
  });
  // La ejecución de cada preset con archivos reales está en tests/browser/presets.browser.test.ts.
});
