/** Herramienta base "metadatos-foto": quita la ubicación GPS o todos los metadatos de un JPEG. */
import { type ToolDefinition, ToolError, type ToolResult } from '../engine.ts';
import {
  APP1,
  COM,
  isExif,
  isIcc,
  isXmp,
  minimalExif,
  parseJpeg,
  type Segment,
  segment,
  Tiff,
  textOf,
  writeJpeg,
} from './jpeg.ts';

export type Mode = 'gps' | 'all';

/** Segmentos APPn/COM que se conservan al quitar todo: JFIF (APP0), perfil de color ICC y Adobe (APP14). */
function keepWhenStrippingAll(s: Segment): boolean {
  if (s.marker === 0xe0 || s.marker === 0xee) return true;
  if (s.marker === 0xe2) return isIcc(s);
  return !(s.marker >= 0xe1 && s.marker <= 0xef) && s.marker !== COM;
}

export function removeMetadata(input: Uint8Array, mode: Mode): ToolResult {
  const { segments, trailing } = parseJpeg(input);
  const out: Uint8Array[] = [];
  const removed = new Set<string>();
  let hadGps = false;
  let orientation = 1;
  let firstExif = true;

  for (const s of segments) {
    if (isExif(s)) {
      const tiff = new Tiff(s.data);
      // Los lectores usan el primer bloque EXIF: de él sale la orientación.
      if (firstExif) orientation = tiff.orientation();
      firstExif = false;
      if (mode === 'all') {
        hadGps ||= tiff.hasGps();
        removed.add('EXIF (cámara, fecha, ubicación…)');
        continue;
      }
      hadGps ||= tiff.removeGps();
      out.push(segment(APP1, tiff.toSegmentData()));
      continue;
    }
    if (mode === 'gps') {
      if (isXmp(s) && /GPS/i.test(textOf(s))) {
        hadGps = true;
        removed.add('XMP con ubicación');
        continue;
      }
      if (s.marker === 0xe2 && !isIcc(s) && trailing.length > 0) {
        removed.add('índice de imágenes secundarias');
        continue;
      }
      out.push(s.bytes);
      continue;
    }
    if (keepWhenStrippingAll(s)) out.push(s.bytes);
    else
      removed.add(
        isXmp(s)
          ? 'XMP'
          : s.marker === COM
            ? 'comentario'
            : s.marker === 0xed
              ? 'IPTC'
              : 'otros metadatos',
      );
  }
  if (mode === 'all' && orientation !== 1)
    out.splice(firstAppIndex(out), 0, segment(APP1, minimalExif(orientation)));
  if (trailing.some((x) => x !== 0)) removed.add('imágenes secundarias incrustadas');

  const bytes = writeJpeg(out);
  verify(bytes, mode);
  return {
    bytes,
    mime: 'image/jpeg',
    extension: 'jpg',
    suffix: mode === 'gps' ? '-sin-gps' : '-sin-metadatos',
    summary: summary(mode, hadGps, [...removed], orientation),
  };
}

/** Inserta el EXIF mínimo justo después de APP0 (JFIF) si existe. */
function firstAppIndex(out: Uint8Array[]): number {
  return out[0]?.[1] === 0xe0 ? 1 : 0;
}

/** Garantía final: el resultado se vuelve a leer y no puede contener ubicación. */
function verify(bytes: Uint8Array, mode: Mode): void {
  const { segments, trailing } = parseJpeg(bytes);
  for (const s of segments) {
    if (isExif(s) && new Tiff(s.data).hasGps())
      throw new ToolError('No se pudo eliminar la ubicación GPS.');
    if (isXmp(s) && (mode === 'all' || /GPS/i.test(textOf(s))))
      throw new ToolError('No se pudieron eliminar los metadatos XMP.');
    if (mode === 'all' && isExif(s) && new Tiff(s.data).entries(new Tiff(s.data).ifd0).length > 1)
      throw new ToolError('No se pudieron eliminar todos los metadatos EXIF.');
  }
  if (trailing.length > 0) throw new ToolError('No se pudieron eliminar las imágenes incrustadas.');
}

function summary(mode: Mode, hadGps: boolean, removed: string[], orientation: number): string {
  if (mode === 'gps')
    return hadGps
      ? 'Ubicación GPS eliminada. El resto de la foto no cambia.'
      : 'Esta foto no tenía ubicación GPS. Puedes descargarla igualmente.';
  if (removed.length === 0) return 'Esta foto no tenía metadatos que quitar.';
  const keep =
    orientation !== 1 ? ' Se ha conservado solo la orientación para que no se gire.' : '';
  return `Metadatos eliminados: ${removed.join(', ')}.${keep}`;
}

export const metadatosFoto: ToolDefinition = {
  accept: () => '.jpg,.jpeg,image/jpeg',
  inputLabel: () => 'Elige una foto JPEG',
  maxBytes: 50 * 1024 * 1024,
  run(input, params) {
    const mode = params.mode;
    if (mode !== 'gps' && mode !== 'all')
      throw new ToolError('Configuración de la herramienta no válida.');
    return removeMetadata(input, mode);
  },
};
