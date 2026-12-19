import { describe, expect, it } from 'vitest';
import { formatBytes } from '../src/engine.ts';
import { centerCrop, compressTo, fitWidth, QUALITY, rotation } from '../src/imagen/geometry.ts';

describe('geometría', () => {
  it('redimensiona manteniendo la proporción y sin agrandar', () => {
    expect(fitWidth({ width: 4000, height: 3000 }, 800)).toEqual({
      width: 800,
      height: 600,
      changed: true,
    });
    expect(fitWidth({ width: 640, height: 480 }, 800).changed).toBe(false);
  });

  it('recorta centrado a la proporción pedida', () => {
    expect(centerCrop({ width: 1600, height: 1200 }, 16, 9)).toMatchObject({
      sx: 0,
      sy: 150,
      sw: 1600,
      sh: 900,
    });
    expect(centerCrop({ width: 1600, height: 1200 }, 1, 1)).toMatchObject({
      sx: 200,
      sy: 0,
      sw: 1200,
      sh: 1200,
    });
    expect(centerCrop({ width: 500, height: 500 }, 1, 1).changed).toBe(false);
  });

  it('girar 90° intercambia ancho y alto; voltear no', () => {
    expect(rotation({ width: 40, height: 20 }, 'derecha')).toMatchObject({ width: 20, height: 40 });
    expect(rotation({ width: 40, height: 20 }, 'espejo')).toMatchObject({ width: 40, height: 20 });
  });

  it('formatea tamaños en español con KB de 1000 bytes', () => {
    expect(formatBytes(99_999)).toBe('99 KB');
    expect(formatBytes(2_340_000)).toBe('2,3 MB');
  });
});

describe('búsqueda de compresión', () => {
  /** Modelo de codificador: el peso crece con la calidad y con el área. */
  const model = (base: number) => async (scale: number, q: number) =>
    new Uint8Array(Math.round(base * scale * scale * (0.2 + q)));

  it('elige la calidad más alta que cabe sin reducir píxeles si no hace falta', async () => {
    const r = await compressTo({ width: 1000, height: 1000 }, 100_000, model(120_000));
    expect(r.bytes.length).toBeLessThanOrEqual(100_000);
    expect(r.scale).toBe(1);
    expect(r.quality).toBeGreaterThan(QUALITY.min);
  });

  it('reduce píxeles cuando ni con calidad mínima cabe', async () => {
    const r = await compressTo({ width: 4000, height: 3000 }, 50_000, model(3_000_000));
    expect(r.bytes.length).toBeLessThanOrEqual(50_000);
    expect(r.scale).toBeLessThan(1);
  });

  it('se rinde con un mensaje claro si tendría que dejarla diminuta', async () => {
    await expect(compressTo({ width: 64, height: 64 }, 10, model(1_000_000))).rejects.toThrow(
      /demasiado pequeña/,
    );
  });
});
