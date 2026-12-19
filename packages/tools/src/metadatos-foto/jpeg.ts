/** Lectura y escritura mínima de JPEG/EXIF (sin dependencias). */
import { ToolError } from '../engine.ts';

export interface Segment {
  marker: number;
  /** Bytes completos del segmento, incluido FF xx y longitud. */
  bytes: Uint8Array;
  /** Datos tras la longitud. */
  data: Uint8Array;
}

export interface ParsedJpeg {
  /** Segmentos de cabecera y de datos, en orden (sin SOI ni EOI). Los SOS incluyen sus datos de imagen. */
  segments: Segment[];
  /** Bytes después de EOI (p. ej. imágenes secundarias incrustadas). */
  trailing: Uint8Array;
}

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
export const APP1 = 0xe1;
export const APP2 = 0xe2;
export const COM = 0xfe;

const ascii = (b: Uint8Array, start: number, len: number) =>
  String.fromCharCode(...b.subarray(start, start + len));

export function detectFormat(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xd8) return 'JPEG';
  if (ascii(b, 1, 3) === 'PNG') return 'PNG';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'WebP';
  if (ascii(b, 4, 4) === 'ftyp')
    return /hei|mif1|avif/.test(ascii(b, 8, 4)) ? 'HEIC/AVIF' : 'MP4/MOV';
  if (ascii(b, 0, 3) === 'GIF') return 'GIF';
  return 'desconocido';
}

const DAMAGED = 'El archivo JPEG está dañado o incompleto.';

export function parseJpeg(b: Uint8Array): ParsedJpeg {
  if (b[0] !== 0xff || b[1] !== SOI) {
    const f = detectFormat(b);
    throw new ToolError(
      f === 'desconocido'
        ? 'Este archivo no es una imagen JPEG.'
        : `Este archivo es ${f}. De momento solo se admiten fotos JPEG (.jpg).`,
    );
  }
  const segments: Segment[] = [];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new ToolError(DAMAGED);
    while (b[i] === 0xff) i++; // bytes de relleno
    const marker = b[i];
    if (marker === undefined) throw new ToolError(DAMAGED);
    const start = i - 1;
    i++;
    if (marker === EOI) return { segments, trailing: b.subarray(i) };
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;
    if (i + 2 > b.length) throw new ToolError(DAMAGED);
    const len = ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
    const end = i + len;
    if (len < 2 || end > b.length) throw new ToolError(DAMAGED);
    let stop = end;
    if (marker === SOS) {
      // Datos de imagen: hasta el siguiente marcador que no sea FF00 ni RSTn.
      while (stop < b.length) {
        if (b[stop] === 0xff) {
          const n = b[stop + 1] ?? 0;
          if (n !== 0x00 && !(n >= 0xd0 && n <= 0xd7) && n !== 0xff) break;
        }
        stop++;
      }
      if (stop >= b.length) throw new ToolError(DAMAGED);
    }
    segments.push({ marker, bytes: b.subarray(start, stop), data: b.subarray(i + 2, end) });
    i = stop;
  }
  throw new ToolError(DAMAGED);
}

export function writeJpeg(segments: Uint8Array[]): Uint8Array {
  const total = 4 + segments.reduce((n, s) => n + s.length, 0);
  const out = new Uint8Array(total);
  out.set([0xff, SOI], 0);
  let o = 2;
  for (const s of segments) {
    out.set(s, o);
    o += s.length;
  }
  out.set([0xff, EOI], o);
  return out;
}

export function segment(marker: number, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length + 4);
  out.set([0xff, marker, (data.length + 2) >> 8, (data.length + 2) & 0xff]);
  out.set(data, 4);
  return out;
}

const EXIF_HEADER = 'Exif\0\0';
const XMP_HEADERS = ['http://ns.adobe.com/xap/1.0/\0', 'http://ns.adobe.com/xmp/extension/\0'];

export const isExif = (s: Segment) => s.marker === APP1 && ascii(s.data, 0, 6) === EXIF_HEADER;
export const isXmp = (s: Segment) =>
  s.marker === APP1 && XMP_HEADERS.some((h) => ascii(s.data, 0, h.length) === h);
export const isIcc = (s: Segment) => s.marker === APP2 && ascii(s.data, 0, 12) === 'ICC_PROFILE\0';
export const textOf = (s: Segment) => new TextDecoder('latin1').decode(s.data);

// ---------- TIFF/EXIF ----------

const TYPE_SIZE: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  6: 1,
  7: 1,
  8: 2,
  9: 4,
  10: 8,
  11: 4,
  12: 8,
  13: 4,
};
export const TAG_GPS = 0x8825;
export const TAG_ORIENTATION = 0x0112;

/** Vista sobre el bloque TIFF de un segmento EXIF (copia modificable). */
export class Tiff {
  readonly bytes: Uint8Array;
  private readonly view: DataView;
  private readonly le: boolean;

  constructor(exifData: Uint8Array) {
    // Copia propia (Buffer de Node comparte memoria con otros datos).
    this.bytes = new Uint8Array(exifData.subarray(6));
    this.view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    const order = ascii(this.bytes, 0, 2);
    if (order !== 'II' && order !== 'MM')
      throw new ToolError('Los metadatos EXIF de esta foto están dañados.');
    this.le = order === 'II';
  }

  u16 = (o: number) => this.view.getUint16(o, this.le);
  u32 = (o: number) => this.view.getUint32(o, this.le);

  private check(o: number, n: number): void {
    if (o < 0 || o + n > this.bytes.length)
      throw new ToolError('Los metadatos EXIF de esta foto están dañados.');
  }

  get ifd0(): number {
    this.check(4, 4);
    return this.u32(4);
  }

  /** Entradas de un IFD: posición de cada entrada, etiqueta, tipo, número y tamaño de datos. */
  entries(ifd: number): { pos: number; tag: number; type: number; count: number; size: number }[] {
    this.check(ifd, 2);
    const n = this.u16(ifd);
    this.check(ifd + 2, n * 12 + 4);
    return Array.from({ length: n }, (_, k) => {
      const pos = ifd + 2 + k * 12;
      const type = this.u16(pos + 2);
      const count = this.u32(pos + 4);
      return { pos, tag: this.u16(pos), type, count, size: (TYPE_SIZE[type] ?? 1) * count };
    });
  }

  find(ifd: number, tag: number) {
    return this.entries(ifd).find((e) => e.tag === tag);
  }

  orientation(): number {
    const e = this.find(this.ifd0, TAG_ORIENTATION);
    return e && e.type === 3 ? this.u16(e.pos + 8) : 1;
  }

  hasGps(): boolean {
    return this.find(this.ifd0, TAG_GPS) !== undefined;
  }

  /** Borra el IFD de GPS (pone a cero todos sus bytes) y quita su puntero del IFD0. */
  removeGps(): boolean {
    const ifd0 = this.ifd0;
    const entries = this.entries(ifd0);
    const idx = entries.findIndex((e) => e.tag === TAG_GPS);
    const gpsEntry = entries[idx];
    if (!gpsEntry) return false;
    const gps = this.u32(gpsEntry.pos + 8);
    for (const e of this.entries(gps)) {
      if (e.size > 4) {
        const off = this.u32(e.pos + 8);
        this.check(off, e.size);
        this.bytes.fill(0, off, off + e.size);
      }
    }
    const n = this.u16(gps);
    this.bytes.fill(0, gps, gps + 2 + n * 12 + 4);
    // Quitar la entrada del IFD0 desplazando las siguientes y el puntero al siguiente IFD.
    const tailStart = gpsEntry.pos + 12;
    const tailEnd = ifd0 + 2 + entries.length * 12 + 4;
    this.bytes.copyWithin(gpsEntry.pos, tailStart, tailEnd);
    this.bytes.fill(0, tailEnd - 12, tailEnd);
    this.view.setUint16(ifd0, entries.length - 1, this.le);
    return true;
  }

  toSegmentData(): Uint8Array {
    const out = new Uint8Array(this.bytes.length + 6);
    out.set(new TextEncoder().encode(EXIF_HEADER), 0);
    out.set(this.bytes, 6);
    return out;
  }
}

/** EXIF mínimo con solo la orientación (para no girar la foto al quitar todo). */
export function minimalExif(orientation: number): Uint8Array {
  const b = new Uint8Array(6 + 8 + 2 + 12 + 4);
  b.set(new TextEncoder().encode(EXIF_HEADER), 0);
  const v = new DataView(b.buffer, 6);
  v.setUint8(0, 0x4d);
  v.setUint8(1, 0x4d); // "MM"
  v.setUint16(2, 42);
  v.setUint32(4, 8);
  v.setUint16(8, 1);
  v.setUint16(10, TAG_ORIENTATION);
  v.setUint16(12, 3);
  v.setUint32(14, 1);
  v.setUint16(18, orientation);
  v.setUint32(22, 0);
  return b;
}
