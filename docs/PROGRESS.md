# PROGRESS

**Fase actual:** 2 — Motor, fuentes y SEO técnico (en PR, rama `f2-motor`)
**Última actualización:** 2026-12-20

## Hecho
- F0 ✅: Node 26 · Git · pnpm 12.30.1 · GitHub CLI 2.108.0 · cuentas GitHub y Cloudflare · repo público.
- F1 ✅ (PR #1): monorepo pnpm + Astro 7 + TS 6, `pnpm check` (7 pasos), CI, generadores, test sin anuncios.
- F1 ✅: `main` protegida (solo PR + CI `check` en verde). sharp excluido (LGPL).
- Licencias: permitidas MIT/Apache/BSD/ISC/BlueOak/CC0; MPL-2.0 solo sin modificar; GPL/LGPL/AGPL caso por caso.
- F2: esquema de herramienta (`params`, `needsSource`), preset (título, descripción, intro, params, fuentes) y fuente.
- F2: `pnpm new:source` + `pnpm sources:verify` (comprueba en la web que el extracto literal sigue ahí).
- F2: sin fuente → no publicable; READY inválido → `pnpm check` en rojo y fuera del build.
- F2: motor `packages/tools` (función pura) + Web Worker genérico + `ToolRunner` común.
- F2: herramienta `metadatos-foto` con 2 presets (quitar GPS / quitar todo); tests con JPEG reales.
- F2: SEO: canonical, sitemap.xml, robots.txt, JSON-LD, migas, enlaces internos, 404 noindex; tests sobre el build.

## Siguiente paso exacto
1. Merge del PR de `f2-motor` con la CI en verde.
2. F3: elegir el lote base de Imágenes del catálogo (empezar por los que no necesitan fuente).

## Bloqueos
- Ninguno.

## Decisiones pendientes (del usuario)
- `siteUrl` provisional `https://fabrica-webs-ia.pages.dev` (factory/site.json): se confirma en F4.

## Decisiones tomadas
- Commits con el email actual de Git.
- Repo `fabrica-webs-ia`, público. Datos del dashboard (F5) en otro repo privado.
- TypeScript 6 (no 7) por compatibilidad con @astrojs/check.
- URLs: `/<categoría>/<preset>/`. De momento la herramienta de metadatos solo admite JPEG.
- Fixtures: imagen codificada por `sips`, metadatos por script propio, comprobados con ImageIO de macOS.
