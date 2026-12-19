/** Decodificar y codificar imágenes con el motor del navegador (OffscreenCanvas, también en Web Workers). */
import { ToolError } from '../engine.ts';
import { detectFormat } from '../formats.ts';
import type { Size } from './geometry.ts';

export const FORMATS = ['jpg', 'png', 'webp'] as const;
export type ImageFormat = (typeof FORMATS)[number];
export const MIME: Record<ImageFormat, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
export const LABEL: Record<ImageFormat, string> = { jpg: 'JPG', png: 'PNG', webp: 'WebP' };
export const ACCEPT: Record<ImageFormat, string> = {
  jpg: '.jpg,.jpeg,image/jpeg',
  png: '.png,image/png',
  webp: '.webp,image/webp',
};
export const ACCEPT_ALL = FORMATS.map((f) => ACCEPT[f]).join(',');
export const MAX_BYTES = 50 * 1024 * 1024;
export const NO_METADATA =
  'La imagen nueva no conserva los metadatos de la original (ni la ubicación).';

const TOO_BIG =
  'La imagen es demasiado grande para tu navegador. Prueba antes a reducir su tamaño.';

export function sniff(bytes: Uint8Array): ImageFormat {
  const f = detectFormat(bytes);
  if (f === 'JPEG') return 'jpg';
  if (f === 'PNG') return 'png';
  if (f === 'WebP') return 'webp';
  if (f === 'HEIC/AVIF')
    throw new ToolError('Este archivo es HEIC/AVIF. De momento se admiten JPG, PNG y WebP.');
  throw new ToolError(
    f === 'desconocido'
      ? 'Este archivo no es una imagen JPG, PNG o WebP.'
      : `Este archivo es ${f}. De momento se admiten JPG, PNG y WebP.`,
  );
}

export interface Decoded extends Size {
  bitmap: ImageBitmap;
  format: ImageFormat;
}

/** Decodifica aplicando la orientación EXIF (la foto queda derecha). */
export async function decode(bytes: Uint8Array): Promise<Decoded> {
  const format = sniff(bytes);
  try {
    const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: MIME[format] }), {
      imageOrientation: 'from-image',
    });
    return { bitmap, format, width: bitmap.width, height: bitmap.height };
  } catch {
    throw new ToolError(
      `No se ha podido leer la imagen: el archivo ${LABEL[format]} parece dañado.`,
    );
  }
}

/** Lienzo con fondo blanco si el formato de salida no admite transparencia. */
export function canvas(size: Size, format: ImageFormat): OffscreenCanvasRenderingContext2D {
  let ctx: OffscreenCanvasRenderingContext2D | null = null;
  try {
    ctx = new OffscreenCanvas(size.width, size.height).getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) throw new ToolError(TOO_BIG);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (format === 'jpg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size.width, size.height);
  }
  return ctx;
}

/** Dibuja reduciendo por pasos (mitades) para que no se vea pixelada. */
export function drawScaled(
  img: Decoded,
  target: Size,
  format: ImageFormat,
): OffscreenCanvasRenderingContext2D {
  let source: CanvasImageSource = img.bitmap;
  let w = img.width;
  let h = img.height;
  while (w / 2 >= target.width * 1.0001 && h / 2 >= target.height) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const step = canvas({ width: w, height: h }, 'png');
    step.drawImage(source, 0, 0, w, h);
    source = step.canvas;
  }
  const ctx = canvas(target, format);
  ctx.drawImage(source, 0, 0, target.width, target.height);
  return ctx;
}

export async function encode(
  ctx: OffscreenCanvasRenderingContext2D,
  format: ImageFormat,
  quality = 0.92,
): Promise<Uint8Array> {
  let blob: Blob;
  try {
    blob = await ctx.canvas.convertToBlob({ type: MIME[format], quality });
  } catch {
    throw new ToolError(TOO_BIG);
  }
  if (blob.type !== MIME[format]) {
    throw new ToolError(
      format === 'webp'
        ? 'Tu navegador no puede crear imágenes WebP. Prueba con Chrome, Edge o Firefox.'
        : `Tu navegador no puede crear imágenes ${LABEL[format]}.`,
    );
  }
  return new Uint8Array(await blob.arrayBuffer());
}

/** ¿Tiene píxeles transparentes? (se mira en una copia pequeña) */
export function hasAlpha(img: Decoded): boolean {
  if (img.format === 'jpg') return false;
  const size = { width: Math.min(img.width, 128), height: Math.min(img.height, 128) };
  const ctx = canvas(size, 'png');
  ctx.drawImage(img.bitmap, 0, 0, size.width, size.height);
  const data = ctx.getImageData(0, 0, size.width, size.height).data;
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 255) < 255) return true;
  return false;
}

export const px = (s: Size) => `${s.width} × ${s.height} px`;

export function result(bytes: Uint8Array, format: ImageFormat, suffix: string, summary: string) {
  return { bytes, mime: MIME[format], extension: format, suffix, summary };
}
