# CLAUDE.md — Herramientas online gratuitas (ES)

Web de herramientas que funcionan en el navegador, en español, que crece con una "fábrica" guiada por Google Search Console. El usuario es principiante: explica los pasos con claridad.
Lee primero `docs/PROGRESS.md`. Plan completo en `docs/ROADMAP.md`; ideas en `docs/CATALOGO.md`.

## 1. Coste cero
- Solo planes gratuitos: GitHub, Cloudflare Pages, Search Console, IndexNow.
- Sin APIs de pago, sin servidor, sin dominio propio (subdominio gratuito de Cloudflare Pages).
- Todo se procesa en el navegador. Los archivos del usuario NUNCA se suben a ningún sitio.

## 2. Nada externo sin OK del usuario
- Pide OK antes de: crear cuentas, el primer despliegue, cualquier compra, activar la monetización.
- Nunca pidas contraseñas, tokens ni claves en el chat. El usuario los introduce él mismo.

## 3. Monetización desactivada
- `MONETIZATION_ENABLED=false` por defecto.
- Con ella desactivada, el build no contiene ningún script publicitario. Un test lo comprueba.

## 4. Motor "herramienta base + presets"
- Cada herramienta se programa UNA vez.
- Cada página nueva es un archivo de preset (formato, medida, plataforma, país, caso de uso) que cambia de verdad el resultado.
- Prohibidas las páginas clonadas que solo cambian el texto.

## 5. No inventar datos
- Especificaciones de terceros (medidas oficiales, límites de plataformas, algoritmos de DNI/IBAN, tipos de IVA) salen de fuentes oficiales guardadas en `factory/sources/` con URL, fecha y extracto literal.
- Sin fuente → estado `NEEDS_REVIEW` → la página no se publica.
- No inventar volúmenes de búsqueda: solo datos reales de Search Console.

## 6. Licencias
- Permitidas: MIT, Apache-2.0, BSD, 0BSD, ISC, BlueOak-1.0.0, CC0-1.0.
- MPL-2.0: solo si la librería se usa sin modificar sus archivos (sin parches ni copias editadas).
- GPL/LGPL/AGPL: bloqueadas salvo OK del usuario caso por caso (`factory/licenses-allow.json`). Cualquier otra licencia: bloqueada hasta revisarla.
- Sin marcas ajenas en nombres/logos. Sin generadores de capturas falsas (chats, recibos, perfiles).

## 7. Ahorro de tokens
- Generar datos (presets JSON/YAML) en lugar de código nuevo; usar los generadores.
- Salida mínima de comandos: `pnpm check` solo muestra un resumen.
- No leer archivos grandes enteros (usar rangos o búsquedas).
- La investigación de fuentes se hace en un subagente.

## 8. Anti-fallos
- Nada está terminado sin `pnpm check` en verde.
- Tests con archivos reales (fixtures de imagen, PDF, etc.).
- Web Workers para el trabajo pesado; la interfaz nunca se bloquea.
- Mensajes de error claros y en español para el usuario final.
- Publicar por rama + PR con la CI en verde. Nunca directo a `main`.
- Commit cada pocas páginas. Los generadores rechazan duplicados (slug, preset, título).

## 9. Progreso
- `docs/PROGRESS.md` siempre actualizado, máximo 40 líneas: fase, hecho, siguiente paso exacto, bloqueos, decisiones pendientes.

## 10. Orden de categorías
Imágenes → PDF → Texto → Redes sociales → Desarrolladores → Documentos → Juegos → E-commerce → Educación → Audio y vídeo.
No se abre una categoría hasta que la anterior tenga su lote base publicado.

## 11. IA
- Texto y redes sociales: primero sin IA.
- IA solo si funciona gratis dentro del navegador y con calidad comprobada.
