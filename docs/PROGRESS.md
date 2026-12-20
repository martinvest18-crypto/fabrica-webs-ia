# PROGRESS

**Fase actual:** 4 — Publicar (todo hecho; esperando a que Google lea el sitemap)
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
- F4 ✅ (PR #4): web publicada en https://fabrica-webs-ia.pages.dev (version.txt = commit de main, CSP activa).
- F4 ✅ (PR #5): Search Console verificada por el usuario y `sitemap.xml` enviado (27 URLs, 200 OK).
- F4 ✅: IndexNow activado (`INDEXNOW_ENABLED=true`); primer envío de 27 URLs → HTTP 202.
- F4 ✅: Web Analytics activa; en la web publicada no hay errores de CSP, ni cookies ni almacenamiento.

## Siguiente paso exacto
1. Usuario (22-23 dic): revisar en Search Console que el sitemap pasa a "Correcto". Si sigue fallando, avisar.
2. Con el sitemap correcto → F4 terminada → F5: dashboard privado (repo privado + datos diarios).

## Bloqueos
- Search Console muestra "No se ha podido obtener" el sitemap (normal al principio; revisar en 1-2 días).

## Decisiones pendientes (del usuario)
- HEIC→JPG: solo con OK expreso (libheif es LGPL).

## Decisiones tomadas
- Commits con el email actual de Git. Repo público; datos del dashboard (F5) en repo privado.
- Cloudflare Pages con integración Git (sin claves en GitHub). TS 6. URLs `/<categoría>/<preset>/`.
- Tests de imagen solo en Chromium. Safari no crea WebP: aviso claro. KB = 1000 bytes.
- Cloudflare Web Analytics: sin cookies ni almacenamiento (comprobado en la web publicada, 2026-12-20).
