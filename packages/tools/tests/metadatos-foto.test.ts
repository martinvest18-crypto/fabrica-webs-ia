import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runTool, ToolError } from '../src/index.ts';
import { isExif, isXmp, parseJpeg, Tiff } from '../src/metadatos-foto/jpeg.ts';

/** Buffer de Node tal cual (comparte memoria): así se prueba también ese caso. */
const fixture = (name: string): Uint8Array =>
  readFileSync(join(import.meta.dirname, 'fixtures', name));
const gpsPhoto = fixture('foto-gps.jpg');
const plainPhoto = fixture('foto-sin-metadatos.jpg');
const latin1 = (b: Uint8Array) => new TextDecoder('latin1').decode(b);
/** Racional 138/10 (segundos de longitud) en little-endian, tal como está en el fixture. */
const LON_SECONDS = latin1(new Uint8Array([138, 0, 0, 0, 10, 0, 0, 0]));

/** Datos de imagen (segmento SOS y siguientes) para comprobar que la imagen no cambia. */
const imageData = (b: Uint8Array) =>
  parseJpeg(b)
    .segments.filter((s) => s.marker === 0xda)
    .map((s) => latin1(s.bytes))
    .join();
const exifs = (b: Uint8Array) =>
  parseJpeg(b)
    .segments.filter(isExif)
    .map((s) => new Tiff(s.data));

describe('el fixture es realista', () => {
  it('contiene GPS en EXIF y en XMP', () => {
    expect(exifs(gpsPhoto).some((t) => t.hasGps())).toBe(true);
    expect(latin1(gpsPhoto)).toContain('GPSLatitude');
    expect(latin1(gpsPhoto)).toContain(LON_SECONDS);
  });
});

const gpsResult = await runTool('metadatos-foto', gpsPhoto, { mode: 'gps' });
const allResult = await runTool('metadatos-foto', gpsPhoto, { mode: 'all' });

describe('preset quitar-gps-foto (mode: gps)', () => {
  const r = gpsResult;
  const text = latin1(r.bytes);

  it('elimina la ubicación de EXIF y XMP, también de los bytes', () => {
    expect(exifs(r.bytes).some((t) => t.hasGps())).toBe(false);
    expect(text).not.toContain('GPSLatitude');
    expect(text).not.toContain(LON_SECONDS);
    expect(r.summary).toMatch(/Ubicación GPS eliminada/);
    expect(r.suffix).toBe('-sin-gps');
  });

  it('conserva la imagen, la cámara, la orientación y el comentario', () => {
    expect(imageData(r.bytes)).toBe(imageData(gpsPhoto));
    expect(text).toContain('Camara de prueba');
    expect(exifs(r.bytes)[0]?.orientation()).toBe(6);
    expect(text).toContain('Comentario de prueba');
  });

  it('es idempotente: la segunda vez ya no hay ubicación', async () => {
    const again = await runTool('metadatos-foto', r.bytes, { mode: 'gps' });
    expect(again.summary).toMatch(/no tenía ubicación/);
  });
});

describe('preset quitar-metadatos-foto (mode: all)', () => {
  const r = allResult;
  const segs = parseJpeg(r.bytes).segments;

  it('quita EXIF, XMP, IPTC y comentarios, y conserva solo la orientación', () => {
    expect(segs.some(isXmp)).toBe(false);
    expect(segs.some((s) => s.marker === 0xfe || s.marker === 0xed)).toBe(false);
    const [exif, ...rest] = exifs(r.bytes);
    expect(rest).toEqual([]);
    expect(exif?.entries(exif.ifd0).map((e) => e.tag)).toEqual([0x0112]);
    expect(exif?.orientation()).toBe(6);
    expect(latin1(r.bytes)).not.toContain('Camara de prueba');
    expect(r.summary).toMatch(/conservado solo la orientación/);
  });

  it('conserva la imagen intacta', () => expect(imageData(r.bytes)).toBe(imageData(gpsPhoto)));

  it('da un resultado distinto del preset de GPS', () => {
    const gps = gpsResult;
    expect(r.bytes.length).toBeLessThan(gps.bytes.length);
    expect(latin1(r.bytes)).not.toBe(latin1(gps.bytes));
  });
});

describe('foto sin ubicación', () => {
  it('lo explica en lugar de fallar', async () => {
    expect((await runTool('metadatos-foto', plainPhoto, { mode: 'gps' })).summary).toMatch(
      /no tenía ubicación/,
    );
  });
});

describe('errores claros', () => {
  const run =
    (b: Uint8Array, mode = 'gps') =>
    () =>
      runTool('metadatos-foto', b, { mode });
  it('PNG: dice que solo se admite JPEG', () =>
    expect(run(fixture('foto.png'))).rejects.toThrow(/es PNG/));
  it('archivo truncado', () =>
    expect(run(fixture('foto-truncada.jpg'))).rejects.toThrow(/dañado o incompleto/));
  it('archivo vacío', () => expect(run(new Uint8Array())).rejects.toThrow(/vacío/));
  it('modo no válido', () => expect(run(gpsPhoto, 'otro')).rejects.toThrow(ToolError));
});
