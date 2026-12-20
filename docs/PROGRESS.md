# PROGRESS

**Fase actual:** 4 — Publicar (código en PR `f4-publicar`; faltan los pasos del usuario)
**Última actualización:** 2026-12-20

## Hecho
- F0 ✅ herramientas y cuentas · F1 ✅ (PR #1) base anti-fallos · F2 ✅ (PR #2) motor, fuentes, SEO.
- F3 ✅ (PR #3): 6 herramientas de imagen, 25 páginas publicables, tests en Chromium real.
- Licencias: MIT/Apache/BSD/ISC/BlueOak/CC0; MPL-2.0 solo sin modificar; GPL/LGPL/AGPL caso por caso.
- F4: `_headers` con CSP estricta (sin código en línea) y cabeceras de seguridad; probado en navegador.
- F4: clave IndexNow pública en `/<clave>.txt`, `version.txt` con el commit publicado.
- F4: `scripts/indexnow.ts` + workflow tras merge (DESACTIVADO hasta OK: variable `INDEXNOW_ENABLED`).
- F4: página `/privacidad/` (noindex), etiqueta de Search Console configurable en `factory/site.json`.
- F4: guía paso a paso en `docs/DESPLIEGUE.md` (valores exactos para Cloudflare Pages).

## Siguiente paso exacto
1. Merge del PR `f4-publicar` con la CI en verde.
2. Usuario: crear el proyecto en Cloudflare Pages siguiendo `docs/DESPLIEGUE.md` §1 (primer despliegue).
3. Confirmar la URL `.pages.dev`; si no es `fabrica-webs-ia.pages.dev`, PR para `factory/site.json`.
4. Usuario: activar Web Analytics (§2) y crear la propiedad de Search Console (§3).

## Bloqueos
- Esperando al usuario para los pasos en Cloudflare y Search Console.

## Decisiones pendientes (del usuario)
- OK para activar el aviso automático a IndexNow.
- HEIC→JPG: solo con OK expreso (libheif es LGPL).

## Decisiones tomadas
- Commits con el email actual de Git. Repo público; datos del dashboard (F5) en repo privado.
- Cloudflare Pages con integración Git (sin claves en GitHub). TS 6. URLs `/<categoría>/<preset>/`.
- Tests de imagen solo en Chromium. Safari no crea WebP: aviso claro. KB = 1000 bytes.
- Cookies de Cloudflare Web Analytics: no confirmado en la documentación; se comprobará en la web publicada.
