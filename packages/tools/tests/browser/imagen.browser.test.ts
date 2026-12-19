import { describe, expect, it } from 'vitest';
import { runTool } from '../../src/index.ts';
import { BLUE, fixture, GREEN, info, near, RED, toWebp, WHITE, YELLOW } from './helpers.ts';

const grande = await fixture('foto-grande.jpg'); // 1600×1200, 1,16 MB
const esquinas = await fixture('esquinas.png'); // 40×20: rojo | verde / azul | amarillo
const transparente = await fixture('transparente.png'); // 20×20: mitad izquierda transparente
const girada = await fixture('foto-gps.jpg'); // 64×48 guardada, orientación EXIF 6 → 48×64 derecha

describe('comprimir-imagen', () => {
  for (const kb of [50, 100, 200, 500, 1000]) {
    it(`deja la foto por debajo de ${kb} KB y sigue siendo un JPG válido`, async () => {
      const r = await runTool('comprimir-imagen', grande, { targetKB: kb });
      expect(r.bytes.length).toBeLessThanOrEqual(kb * 1000);
      const out = await info(r.bytes);
      expect(out.format).toBe('jpg');
      expect(out.width / out.height).toBeCloseTo(4 / 3, 1);
    });
  }

  it('cuanto menor el objetivo, menor el archivo (los presets dan resultados distintos)', async () => {
    const a = await runTool('comprimir-imagen', grande, { targetKB: 50 });
    const b = await runTool('comprimir-imagen', grande, { targetKB: 500 });
    expect(a.bytes.length).toBeLessThan(b.bytes.length);
  });

  it('no toca una imagen que ya pesa menos', async () => {
    const r = await runTool('comprimir-imagen', esquinas, { targetKB: 100 });
    expect(r.bytes).toEqual(esquinas);
    expect(r.summary).toMatch(/ya pesa/);
  });

  it('un WebP comprimido sigue siendo WebP', async () => {
    const webp = await toWebp(grande);
    const r = await runTool('comprimir-imagen', webp, { targetKB: 100 });
    expect((await info(r.bytes)).format).toBe('webp');
    expect(r.bytes.length).toBeLessThanOrEqual(100_000);
  });
});

describe('convertir-imagen', () => {
  it('PNG a JPG: rellena de blanco lo transparente', async () => {
    const r = await runTool('convertir-imagen', transparente, { from: 'png', to: 'jpg' });
    const out = await info(r.bytes);
    expect(out.format).toBe('jpg');
    expect(near(out.pixel(2, 10), WHITE)).toBe(true);
    expect(near(out.pixel(17, 10), RED)).toBe(true);
    expect(r.summary).toMatch(/transparentes/);
  });

  it('JPG a PNG y JPG a WebP mantienen el tamaño', async () => {
    for (const to of ['png', 'webp'] as const) {
      const out = await info(
        (await runTool('convertir-imagen', grande, { from: 'jpg', to })).bytes,
      );
      expect([out.format, out.width, out.height]).toEqual([to, 1600, 1200]);
    }
  });

  it('WebP a PNG conserva la transparencia', async () => {
    const r = await runTool('convertir-imagen', await toWebp(transparente), {
      from: 'webp',
      to: 'png',
    });
    const out = await info(r.bytes);
    expect(out.format).toBe('png');
    expect(out.pixel(2, 10)[3]).toBe(0);
  });

  it('avisa si el archivo no es del formato de la página, y si ya está en el de destino', async () => {
    const r = await runTool('convertir-imagen', grande, { from: 'png', to: 'webp' });
    expect(r.summary).toMatch(/Tu archivo era JPG, no PNG/);
    expect(
      (await runTool('convertir-imagen', esquinas, { from: 'jpg', to: 'png' })).summary,
    ).toMatch(/ya es PNG/);
  });
});

describe('redimensionar-imagen', () => {
  it('reduce al ancho pedido sin deformar', async () => {
    const out = await info((await runTool('redimensionar-imagen', grande, { width: 800 })).bytes);
    expect([out.width, out.height]).toEqual([800, 600]);
  });

  it('no agranda imágenes pequeñas', async () => {
    const r = await runTool('redimensionar-imagen', esquinas, { width: 800 });
    expect(r.bytes).toEqual(esquinas);
    expect(r.summary).toMatch(/no se agranda/);
  });
});

describe('recortar-imagen', () => {
  const cases = [
    [16, 9, 1600, 900],
    [1, 1, 1200, 1200],
    [9, 16, 675, 1200],
    [4, 3, 1600, 1200],
  ] as const;
  for (const [rw, rh, w, h] of cases) {
    it(`${rw}:${rh} → ${w}×${h}`, async () => {
      const r = await runTool('recortar-imagen', grande, { ratioW: rw, ratioH: rh });
      const out = await info(r.bytes);
      expect([out.width, out.height]).toEqual([w, h]);
    });
  }
});

describe('girar-imagen', () => {
  // esquinas.png: arriba-izquierda roja, arriba-derecha verde, abajo-izquierda azul, abajo-derecha amarilla.
  const cases = [
    ['derecha', 20, 40, BLUE],
    ['izquierda', 20, 40, GREEN],
    ['180', 40, 20, YELLOW],
    ['espejo', 40, 20, GREEN],
    ['vertical', 40, 20, BLUE],
  ] as const;
  for (const [op, w, h, topLeft] of cases) {
    it(`${op}: ${w}×${h} y la esquina superior izquierda cambia de color`, async () => {
      const out = await info((await runTool('girar-imagen', esquinas, { op })).bytes);
      expect([out.format, out.width, out.height]).toEqual(['png', w, h]);
      expect(out.pixel(1, 1)).toEqual(topLeft);
    });
  }

  it('respeta la orientación EXIF de las fotos del móvil', async () => {
    const out = await info((await runTool('girar-imagen', girada, { op: 'derecha' })).bytes);
    expect([out.width, out.height]).toEqual([64, 48]);
  });
});

describe('errores claros', () => {
  const heic = new Uint8Array([0, 0, 0, 24, ...new TextEncoder().encode('ftypheic'), 0, 0, 0, 0]);
  it('HEIC: dice qué formatos se admiten', async () => {
    await expect(runTool('comprimir-imagen', heic, { targetKB: 100 })).rejects.toThrow(
      /HEIC.*JPG, PNG y WebP/,
    );
  });
  it('archivo que no es una imagen', async () => {
    await expect(
      runTool('girar-imagen', new TextEncoder().encode('hola'), { op: '180' }),
    ).rejects.toThrow(/no es una imagen/);
  });
  it('imagen dañada', async () => {
    await expect(runTool('girar-imagen', grande.subarray(0, 400), { op: '180' })).rejects.toThrow(
      /dañado/,
    );
  });
});
