/** Herramienta base "girar-imagen": girar 90°/180° o voltear en espejo. */
import { enumParam, type ToolDefinition } from '../engine.ts';
import { ACCEPT_ALL, canvas, decode, encode, MAX_BYTES, NO_METADATA, result } from './canvas.ts';
import { ROTATIONS, rotation } from './geometry.ts';

const DONE: Record<(typeof ROTATIONS)[number], [string, string]> = {
  derecha: ['-girada', 'Girada 90° a la derecha.'],
  izquierda: ['-girada', 'Girada 90° a la izquierda.'],
  '180': ['-girada', 'Girada 180°.'],
  espejo: ['-espejo', 'Volteada en horizontal (espejo).'],
  vertical: ['-volteada', 'Volteada en vertical.'],
};

export const girarImagen: ToolDefinition = {
  accept: () => ACCEPT_ALL,
  inputLabel: () => 'Elige una imagen (JPG, PNG o WebP)',
  maxBytes: MAX_BYTES,
  async run(input, params) {
    const op = enumParam(params, 'op', ROTATIONS);
    const img = await decode(input);
    const r = rotation(img, op);
    const ctx = canvas(r, img.format);
    const [a, b, c, d, e, f] = r.matrix;
    ctx.setTransform(a, b, c, d, e, f);
    ctx.drawImage(img.bitmap, 0, 0);
    const bytes = await encode(ctx, img.format, 0.95);
    const [suffix, text] = DONE[op];
    return result(bytes, img.format, suffix, `${text} ${NO_METADATA}`);
  },
};
