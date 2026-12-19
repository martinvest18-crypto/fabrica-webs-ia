/** Cálculos puros de tamaño, recorte y giro (probados en Node). */
import { ToolError } from '../engine.ts';

export interface Size {
  width: number;
  height: number;
}

/** Ancho objetivo manteniendo la proporción. Nunca agranda. */
export function fitWidth(src: Size, width: number): Size & { changed: boolean } {
  if (src.width <= width) return { ...src, changed: false };
  return {
    width,
    height: Math.max(1, Math.round((src.height * width) / src.width)),
    changed: true,
  };
}

/** Rectángulo centrado con la proporción rw:rh lo más grande posible. */
export function centerCrop(src: Size, rw: number, rh: number) {
  const target = rw / rh;
  let sw = src.width;
  let sh = Math.round(src.width / target);
  if (sh > src.height) {
    sh = src.height;
    sw = Math.round(src.height * target);
  }
  sw = Math.min(sw, src.width);
  sh = Math.min(sh, src.height);
  return {
    sx: Math.floor((src.width - sw) / 2),
    sy: Math.floor((src.height - sh) / 2),
    sw,
    sh,
    changed: sw !== src.width || sh !== src.height,
  };
}

export const ROTATIONS = ['derecha', 'izquierda', '180', 'espejo', 'vertical'] as const;
export type Rotation = (typeof ROTATIONS)[number];

/** Tamaño de salida y transformación (a, b, c, d, e, f) para dibujar la imagen girada. */
export function rotation(src: Size, op: Rotation) {
  const { width: w, height: h } = src;
  switch (op) {
    case 'derecha':
      return { width: h, height: w, matrix: [0, 1, -1, 0, h, 0] as const };
    case 'izquierda':
      return { width: h, height: w, matrix: [0, -1, 1, 0, 0, w] as const };
    case '180':
      return { width: w, height: h, matrix: [-1, 0, 0, -1, w, h] as const };
    case 'espejo':
      return { width: w, height: h, matrix: [-1, 0, 0, 1, w, 0] as const };
    case 'vertical':
      return { width: w, height: h, matrix: [1, 0, 0, -1, 0, h] as const };
  }
}

/** Codifica con escala (0–1] y calidad (0–1]. */
export type Encoder = (scale: number, quality: number) => Promise<Uint8Array>;

export const QUALITY = { max: 0.92, min: 0.4 } as const;
const MIN_SIDE = 32;

/**
 * Busca la mejor calidad que quepa en maxBytes. Si ni con la calidad mínima cabe,
 * reduce el tamaño en píxeles y vuelve a buscar.
 */
export async function compressTo(
  src: Size,
  maxBytes: number,
  encode: Encoder,
): Promise<{ bytes: Uint8Array; scale: number; quality: number }> {
  let scale = 1;
  for (let round = 0; round < 8; round++) {
    if (Math.min(src.width, src.height) * scale < MIN_SIDE) break;
    const best = await encode(scale, QUALITY.max);
    if (best.length <= maxBytes) return { bytes: best, scale, quality: QUALITY.max };
    const worst = await encode(scale, QUALITY.min);
    if (worst.length > maxBytes) {
      scale *= Math.min(0.9, Math.max(0.3, Math.sqrt(maxBytes / worst.length) * 0.95));
      continue;
    }
    let lo: number = QUALITY.min;
    let hi: number = QUALITY.max;
    let found: { bytes: Uint8Array; scale: number; quality: number } = {
      bytes: worst,
      scale,
      quality: lo,
    };
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2;
      const bytes = await encode(scale, mid);
      if (bytes.length <= maxBytes) {
        found = { bytes, scale, quality: mid };
        lo = mid;
      } else hi = mid;
    }
    return found;
  }
  throw new ToolError(
    'No se ha podido reducir la imagen a ese peso sin dejarla demasiado pequeña.',
  );
}
