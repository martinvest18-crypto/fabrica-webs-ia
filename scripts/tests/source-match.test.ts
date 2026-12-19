import { describe, expect, it } from 'vitest';
import { quoteMatches } from '../source-match.ts';

describe('verificación de extractos', () => {
  const html =
    '<p>La fotografía será <b>en color</b>,&nbsp;con fondo\n blanco.</p><script>x="falso"</script>';
  it('encuentra el extracto aunque cambien etiquetas y espacios', () => {
    expect(quoteMatches(html, 'La fotografía será en color, con fondo blanco.')).toBe(true);
  });
  it('no encuentra texto inventado ni texto de scripts', () => {
    expect(quoteMatches(html, 'fondo azul')).toBe(false);
    expect(quoteMatches(html, 'falso')).toBe(false);
  });
});
