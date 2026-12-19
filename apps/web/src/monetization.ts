/** Solo el valor exacto "true" activa la monetización; cualquier otro valor la deja desactivada. */
export function parseMonetizationFlag(value: string | undefined): boolean {
  return value === 'true';
}
