/** Detección de formato por los primeros bytes (no por la extensión del archivo). */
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
