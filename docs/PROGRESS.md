# PROGRESS

**Fase actual:** 1 — Base anti-fallos (en PR, rama `f1-base`)
**Última actualización:** 2026-12-20

## Hecho
- F0 ✅: Node 26 · Git · pnpm 12.30.1 · GitHub CLI 2.108.0 (sesión: martinvest18-crypto) · cuenta Cloudflare.
- F0 ✅: repo público https://github.com/martinvest18-crypto/fabrica-webs-ia, docs en `main`.
- F1: monorepo pnpm (`apps/web` Astro 7 estático, `packages/factory`), TypeScript 6 estricto, Biome.
- F1: `pnpm check` = lint · tipos ts · tipos astro · factory · build · tests · licencias (verde en local).
- F1: test de cero scripts publicitarios/externos con `MONETIZATION_ENABLED=false` + control positivo.
- F1: generadores `pnpm new:tool` / `pnpm new:preset` (rechazan duplicados y categorías no abiertas).
- F1: CI en `.github/workflows/ci.yml` (pnpm check en cada PR).
- `main` protegida (ruleset "Proteger main"): solo PR + CI `check` en verde, sin force-push ni borrado.
- sharp excluido (libvips es LGPL); Astro sin optimización de imágenes en build.

## Siguiente paso exacto
1. El usuario hace merge del PR #1 (CI en verde).
2. Empezar F2: esquema de preset, motor de herramienta, registro de fuentes.

## Bloqueos
- Ninguno.

## Decisiones pendientes (del usuario)
- Licencias de dependencias de build: ISC×13, BlueOak×3, CC0×1 (permisivas) y MPL-2.0×2 (lightningcss, copyleft débil). ¿Se aceptan?

## Decisiones tomadas
- Commits con el email actual de Git.
- Repo `fabrica-webs-ia`, público. Datos del dashboard (F5) en otro repo privado.
- TypeScript 6 (no 7) por compatibilidad con @astrojs/check.
