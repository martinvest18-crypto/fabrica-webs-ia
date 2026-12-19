# PROGRESS

**Fase actual:** 3 — Lote base de Imágenes (en PR, rama `f3-imagenes`)
**Última actualización:** 2026-12-20

## Hecho
- F0 ✅: Node 26 · Git · pnpm 12.30.1 · GitHub CLI · cuentas GitHub y Cloudflare · repo público.
- F1 ✅ (PR #1): monorepo pnpm + Astro 7 + TS 6, `pnpm check`, CI, generadores, test sin anuncios, `main` protegida.
- F2 ✅ (PR #2): esquema herramienta/preset/fuente, `new:source`, `sources:verify`, motor + Web Worker, SEO técnico.
- Licencias: MIT/Apache/BSD/ISC/BlueOak/CC0; MPL-2.0 solo sin modificar; GPL/LGPL/AGPL caso por caso.
- F3: 5 herramientas nuevas con el motor del navegador (OffscreenCanvas, en Web Worker): comprimir,
  convertir, redimensionar, recortar, girar/voltear. 23 presets nuevos → 25 páginas publicables.
- F3: `pnpm new:presets <lote.json>` (crea un lote entero o nada: rechaza duplicados y clones).
- F3: tests en Chromium real (Vitest browser + Playwright): 55 tests con imágenes reales y el Worker real.
- F3: CI instala Chromium de pruebas (con caché). Listados ordenados de forma natural (50 KB … 1 MB).

## Siguiente paso exacto
1. Merge del PR de `f3-imagenes` con la CI en verde → F3 terminada.
2. F4: crear el proyecto en Cloudflare Pages (primer despliegue: necesita OK del usuario).

## Bloqueos
- Ninguno.

## Decisiones pendientes (del usuario)
- `siteUrl` provisional `https://fabrica-webs-ia.pages.dev` (factory/site.json): se confirma en F4.
- HEIC→JPG: solo con OK expreso (libheif es LGPL). De momento HEIC da un mensaje claro.

## Decisiones tomadas
- Commits con el email actual de Git. Repo público; datos del dashboard (F5) en repo privado.
- TypeScript 6 (no 7) por compatibilidad con @astrojs/check. URLs: `/<categoría>/<preset>/`.
- Tests de imagen solo en Chromium (no WebKit). Safari no crea WebP: se avisa con un mensaje claro.
- KB = 1000 bytes al comprimir (cumple también límites que cuentan 1024).
- Las herramientas de lienzo no conservan metadatos (se dice en el resumen).
