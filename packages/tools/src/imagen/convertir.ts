/** Herramienta base "convertir-imagen": de un formato (from) a otro (to). */
import { enumParam, type ToolDefinition, ToolError } from '../engine.ts';
import {
  ACCEPT,
  canvas,
  decode,
  encode,
  FORMATS,
  hasAlpha,
  LABEL,
  MAX_BYTES,
  NO_METADATA,
  px,
  result,
} from './canvas.ts';

export const convertirImagen: ToolDefinition = {
  accept: (params) => ACCEPT[enumParam(params, 'from', FORMATS)],
  inputLabel: (params) => `Elige una imagen ${LABEL[enumParam(params, 'from', FORMATS)]}`,
  maxBytes: MAX_BYTES,
  async run(input, params) {
    const from = enumParam(params, 'from', FORMATS);
    const to = enumParam(params, 'to', FORMATS);
    if (from === to) throw new ToolError('Configuración de la herramienta no válida.');
    const img = await decode(input);
    const suffix = '';
    if (img.format === to)
      return result(input, to, suffix, `Tu imagen ya es ${LABEL[to]}: no hace falta convertirla.`);
    const alpha = to === 'jpg' && hasAlpha(img);
    const ctx = canvas(img, to);
    ctx.drawImage(img.bitmap, 0, 0);
    const bytes = await encode(ctx, to, 0.92);
    const notes = [
      `Convertida de ${LABEL[img.format]} a ${LABEL[to]} (${px(img)}).`,
      img.format !== from
        ? `Tu archivo era ${LABEL[img.format]}, no ${LABEL[from]}, pero se ha convertido igualmente.`
        : '',
      alpha
        ? 'Las zonas transparentes se han rellenado de blanco porque JPG no admite transparencia.'
        : '',
      NO_METADATA,
    ];
    return result(bytes, to, suffix, notes.filter(Boolean).join(' '));
  },
};
