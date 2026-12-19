import { parseMonetizationFlag } from './monetization.ts';

/**
 * Monetización desactivada por defecto. Con false, el build no lleva ningún script
 * publicitario (lo comprueba apps/web/tests/no-ads.test.ts). Activarla requiere el OK del usuario (F9).
 */
export const MONETIZATION_ENABLED = parseMonetizationFlag(import.meta.env.MONETIZATION_ENABLED);
