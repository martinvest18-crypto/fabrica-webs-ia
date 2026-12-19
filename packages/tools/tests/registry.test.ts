import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findRoot, loadFactory, publishablePresets } from '@fabrica/factory';
import { describe, expect, it } from 'vitest';
import { runTool, TOOLS } from '../src/index.ts';

const factory = loadFactory(findRoot(import.meta.dirname));
const sample: Record<string, string> = { 'metadatos-foto': 'foto-gps.jpg' };

describe('registro de herramientas', () => {
  it('cada herramienta de factory/tools tiene implementación y viceversa', () => {
    expect(Object.keys(TOOLS).sort()).toEqual(factory.tools.map((t) => t.id).sort());
  });

  it('cada preset publicable se ejecuta con un archivo real', () => {
    for (const p of publishablePresets(factory)) {
      const file = sample[p.tool];
      expect(file, `Falta archivo de ejemplo para ${p.tool}`).toBeDefined();
      const input = new Uint8Array(readFileSync(join(import.meta.dirname, 'fixtures', file ?? '')));
      expect(runTool(p.tool, input, p.params).bytes.length).toBeGreaterThan(0);
    }
  });
});
