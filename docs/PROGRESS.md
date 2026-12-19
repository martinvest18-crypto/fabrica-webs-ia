# PROGRESS

**Fase actual:** 1 — Base anti-fallos (F0 terminada ✅)
**Última actualización:** 2026-12-20

## Hecho
- Documentación inicial: `CLAUDE.md`, `docs/ROADMAP.md`, `docs/CATALOGO.md`, `docs/PROGRESS.md`.
- F0 ✅: Node.js v26.15.1 (LTS) · Git 2.39.5 · pnpm 12.30.1 (en ~/.npm-global, PATH en ~/.zshrc).
- F0 ✅: cuentas gratuitas de GitHub (martinvest18-crypto) y Cloudflare (vinculada a GitHub).
- F0 ✅: repo público vacío https://github.com/martinvest18-crypto/fabrica-webs-ia — clonado de prueba OK.
- Aún no hay código.

## Siguiente paso exacto
1. Convertir la carpeta local del proyecto en repo Git con `origin` = el repo de GitHub.
2. Primer commit con la documentación (rama `main`).
3. Elegir cómo se autentica el usuario para hacer `git push` (ver decisiones).
4. Empezar F1: monorepo pnpm + Astro + TypeScript, `pnpm check`, CI.

## Bloqueos
- Ninguno.

## Decisiones pendientes (del usuario)
- Autenticación para `git push`: recomendado GitHub CLI (`gh auth login`, inicio de sesión en el navegador, sin contraseñas en el chat).
- OK para el primer push de la documentación a `main` (repo vacío; a partir de ahí, todo por rama + PR).

## Decisiones tomadas
- Repo `fabrica-webs-ia`, público. Datos del dashboard (F5) en otro repo privado.
