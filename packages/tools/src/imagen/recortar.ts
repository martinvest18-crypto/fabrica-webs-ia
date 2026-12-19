/** Herramienta base "recortar-imagen": recorte centrado a una proporción (ratioW:ratioH). */
import { numberParam, type ToolDefinition } from '../engine.ts';
import {
  ACCEPT_ALL,
  canvas,
  decode,
  encode,
  MAX_BYTES,
  NO_METADATA,
  px,
  result,
} from './canvas.ts';
import { centerCrop } from './geometry.ts';

export const recortarImagen: ToolDefinition = {
  accept: () => ACCEPT_ALL,
  inputLabel: () => 'Elige una imagen (JPG, PNG o WebP)',
  maxBytes: MAX_BYTES,
  async run(input, params) {
    const rw = numberParam(params, 'ratioW', 1, 100);
    const rh = numberParam(params, 'ratioH', 1, 100);
    const img = await decode(input);
    const crop = centerCrop(img, rw, rh);
    const suffix = `-${rw}x${rh}`;
    if (!crop.changed)
      return result(input, img.format, suffix, `Tu imagen ya tiene proporción ${rw}:${rh}.`);
    const size = { width: crop.sw, height: crop.sh };
    const ctx = canvas(size, img.format);
    ctx.drawImage(img.bitmap, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, crop.sw, crop.sh);
    const bytes = await encode(ctx, img.format, 0.95);
    return result(
      bytes,
      img.format,
      suffix,
      `Recortada de ${px(img)} a ${px(size)} (${rw}:${rh}, desde el centro). ${NO_METADATA}`,
    );
  },
};
