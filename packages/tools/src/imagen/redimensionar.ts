/** Herramienta base "redimensionar-imagen": a un ancho en píxeles, sin deformar ni agrandar. */
import { numberParam, type ToolDefinition } from '../engine.ts';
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
import { fitWidth } from './geometry.ts';

export const redimensionarImagen: ToolDefinition = {
  accept: () => ACCEPT_ALL,
  inputLabel: () => 'Elige una imagen (JPG, PNG o WebP)',
  maxBytes: MAX_BYTES,
  async run(input, params) {
    const width = numberParam(params, 'width', 16, 10_000);
    const img = await decode(input);
    const target = fitWidth(img, width);
    const suffix = `-${width}px`;
    if (!target.changed)
      return result(
        input,
        img.format,
        suffix,
        `Tu imagen mide ${img.width} px de ancho, no más de ${width} px: no se agranda para no perder nitidez.`,
      );
    const bytes = await encode(drawScaled(img, target, img.format), img.format, 0.92);
    return result(
      bytes,
      img.format,
      suffix,
      `Redimensionada de ${px(img)} a ${px(target)}. ${NO_METADATA}`,
    );
  },
};
