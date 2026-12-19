/** Texto visible de un HTML, normalizado para comparar extractos literales. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

const squash = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/ ([,.;:!?)])/g, '$1')
    .trim()
    .toLowerCase();

/** ¿Aparece el extracto literal en la página? (ignora espacios y mayúsculas) */
export function quoteMatches(html: string, quote: string): boolean {
  return squash(htmlToText(html)).includes(squash(quote));
}
