/** Herramienta base "comprimir-imagen": deja la imagen por debajo de un peso (targetKB). */
import { formatBytes, numberParam, type ToolDefinition } from '../engine.ts';
import {
  ACCEPT_ALL,
  decode,
  drawScaled,
  encode,
  MAX_BYTES,
  NO_METADATA,
  px,
  result,
} from './canvas.ts';
import { compressTo } from './geometry.ts';

export const comprimirImagen: ToolDefinition = {
  accept: () => ACCEPT_ALL,
  inputLabel: () => 'Elige una imagen (JPG, PNG o WebP)',
  maxBytes: MAX_BYTES,
  async run(input, params) {
    const targetKB = numberParam(params, 'targetKB', 5, 20_000);
    const maxBytes = targetKB * 1000;
    const suffix =
      targetKB >= 1000 && targetKB % 1000 === 0 ? `-${targetKB / 1000}mb` : `-${targetKB}kb`;
    const img = await decode(input);
    if (input.length <= maxBytes)
      return result(
        input,
        img.format,
        suffix,
        `Tu imagen ya pesa ${formatBytes(input.length)}: no hace falta comprimirla.`,
      );
    // PNG no tiene calidad ajustable: se pasa a JPG. WebP sigue en WebP.
    const format = img.format === 'webp' ? 'webp' : 'jpg';
    const out = await compressTo(img, maxBytes, (scale, quality) => {
      const size = {
        width: Math.max(1, Math.round(img.width * scale)),
        height: Math.max(1, Math.round(img.height * scale)),
      };
      return encode(drawScaled(img, size, format), format, quality);
    });
    const size = {
      width: Math.round(img.width * out.scale),
      height: Math.round(img.height * out.scale),
    };
    const notes = [
      `De ${formatBytes(input.length)} a ${formatBytes(out.bytes.length)} (calidad ${Math.round(out.quality * 100)} %, ${px(size)}).`,
      out.scale < 1
        ? `Para bajar de ${formatBytes(maxBytes)} se ha reducido desde ${px(img)}.`
        : '',
      img.format === 'png'
        ? 'Se ha convertido a JPG porque PNG no se puede comprimir con pérdida.'
        : '',
      NO_METADATA,
    ];
    return result(out.bytes, format, suffix, notes.filter(Boolean).join(' '));
  },
};
