/** Utilidades para tests en Chromium real: cargar fixtures y leer el resultado píxel a píxel. */
import { sniff } from '../../src/imagen/canvas.ts';

export async function fixture(name: string): Promise<Uint8Array> {
  const res = await fetch(new URL(`../fixtures/${name}`, import.meta.url));
  if (!res.ok) throw new Error(`No se encuentra el fixture ${name}`);
  return new Uint8Array(await res.arrayBuffer());
}

export interface Info {
  format: string;
  width: number;
  height: number;
  /** [r, g, b, a] del píxel (x, y). */
  pixel(x: number, y: number): number[];
}

export async function info(bytes: Uint8Array): Promise<Info> {
  const format = sniff(bytes);
  const bitmap = await createImageBitmap(new Blob([bytes as BlobPart]), {
    imageOrientation: 'from-image',
  });
  const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
  if (!ctx) throw new Error('sin contexto 2d');
  ctx.drawImage(bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
  return {
    format,
    width: bitmap.width,
    height: bitmap.height,
    pixel: (x, y) =>
      Array.from(data.subarray((y * bitmap.width + x) * 4, (y * bitmap.width + x) * 4 + 4)),
  };
}

/** Convierte un fixture a WebP con el codificador de Chromium (independiente de nuestro código). */
export async function toWebp(bytes: Uint8Array): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(new Blob([bytes as BlobPart]));
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 1 });
  return new Uint8Array(await blob.arrayBuffer());
}

/** Colores puros con tolerancia por compresión. */
export const near = (a: number[], b: number[], tol = 40) =>
  a.every((v, i) => Math.abs(v - (b[i] ?? 0)) <= tol);
export const RED = [255, 0, 0, 255];
export const GREEN = [0, 255, 0, 255];
export const BLUE = [0, 0, 255, 255];
export const YELLOW = [255, 255, 0, 255];
export const WHITE = [255, 255, 255, 255];
