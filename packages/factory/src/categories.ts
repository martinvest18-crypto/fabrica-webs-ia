/** Orden obligatorio de apertura de categorías (CLAUDE.md §10). */
export const CATEGORIES = [
  { id: 'imagenes', name: 'Imágenes' },
  { id: 'pdf', name: 'PDF' },
  { id: 'texto', name: 'Texto' },
  { id: 'redes-sociales', name: 'Redes sociales' },
  { id: 'desarrolladores', name: 'Desarrolladores' },
  { id: 'documentos', name: 'Documentos' },
  { id: 'juegos', name: 'Juegos' },
  { id: 'e-commerce', name: 'E-commerce' },
  { id: 'educacion', name: 'Educación' },
  { id: 'audio-video', name: 'Audio y vídeo' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export function isCategoryId(value: string): value is CategoryId {
  return CATEGORIES.some((c) => c.id === value);
}

/** Las categorías abiertas deben ser las primeras del orden, sin saltos. */
export function validateOpenCategories(open: readonly string[]): string[] {
  const errors: string[] = [];
  open.forEach((id, i) => {
    if (!isCategoryId(id)) errors.push(`Categoría desconocida en factory/config.json: "${id}".`);
    else if (CATEGORIES[i]?.id !== id)
      errors.push(
        `Orden de categorías incumplido: "${id}" no puede abrirse antes que "${CATEGORIES[i]?.id}".`,
      );
  });
  return errors;
}
