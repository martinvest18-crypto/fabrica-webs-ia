/** Cada preset publicable de factory/presets se ejecuta con un archivo real en Chromium. */
import { describe, expect, it } from 'vitest';
import { runTool } from '../../src/index.ts';
import { fixture, info, toWebp } from './helpers.ts';

interface Preset {
  slug: string;
  tool: string;
  status: string;
  params: Record<string, unknown>;
}
const presets = Object.values(
  import.meta.glob<Preset>('../../../../factory/presets/**/*.json', {
    eager: true,
    import: 'default',
  }),
);

async function sampleFor(p: Preset): Promise<Uint8Array> {
  if (p.tool === 'metadatos-foto') return fixture('foto-gps.jpg');
  if (p.tool === 'convertir-imagen' && p.params.from === 'png') return fixture('transparente.png');
  if (p.tool === 'convertir-imagen' && p.params.from === 'webp')
    return toWebp(await fixture('esquinas.png'));
  return fixture('foto-grande.jpg');
}

describe('todos los presets READY funcionan con archivos reales', () => {
  it('hay presets', () => expect(presets.length).toBeGreaterThan(0));
  for (const p of presets.filter((x) => x.status === 'READY')) {
    it(p.slug, async () => {
      const r = await runTool(p.tool, await sampleFor(p), p.params);
      expect(r.bytes.length).toBeGreaterThan(0);
      expect(r.mime).toBe(`image/${r.extension === 'jpg' ? 'jpeg' : r.extension}`);
      expect((await info(r.bytes)).width).toBeGreaterThan(0);
      expect(r.summary.length).toBeGreaterThan(10);
    });
  }
});
