# PROGRESS

**Fase actual:** 5 — Dashboard privado (código en main; falta conectar las claves)
**Última actualización:** 2026-12-24

## Hecho
- F0 ✅ cuentas · F1 ✅ (PR #1) base anti-fallos · F2 ✅ (PR #2) motor, fuentes, SEO.
- F3 ✅ (PR #3): 6 herramientas de imagen, 25 páginas publicables, tests en Chromium real.
- Licencias: MIT/Apache/BSD/ISC/BlueOak/CC0; MPL-2.0 solo sin modificar; GPL/LGPL/AGPL caso por caso.
- F4 ✅ (PR #4-#6): web en https://fabrica-webs-ia.pages.dev con CSP estricta y `/privacidad/`; Search Console
  verificada y portada ya indexada; IndexNow avisa solo tras cada merge; Web Analytics activa, sin cookies.
- F5 (PR #7): `apps/dashboard` listo y con tests: recogida (Search Console + Cloudflare), estado del sitemap, alerta
  a los >4 días, HTML y README, "sin datos" en vez de ceros, demo SIMULADO (`pnpm dashboard:demo`).
- F5: repo privado `fabrica-webs-ia-datos` creado; recogida diaria (07:23 UTC) probada sin claves: "sin datos".

## Siguiente paso exacto
1. Usuario: claves de Google y Cloudflare en GitHub Secrets del repo privado (DASHBOARD.md §2-4).
2. Lanzar "Recogida diaria" (§5) y comprobar los campos de la consulta de Cloudflare (`src/cloudflare.ts`):
   su documentación no los lista. F5 termina con 7 días seguidos de datos reales.

## Pendiente, sin bloquear nada
- Sitemap: el 23 dic se reenvió en Search Console como `sitemap.xml?v=2` y sigue en "No se ha podido obtener".
  El usuario lo revisa el 25-26 dic. En la web está bien (23 dic: 200, `application/xml`, sin noindex ni
  redirecciones, también con user-agent de Googlebot; robots.txt igual), así que no hay nada que arreglar.

## Bloqueos
- F5 espera las claves del usuario (paso 1).

## Decisiones pendientes (del usuario)
- HEIC→JPG: solo con OK expreso (libheif es LGPL).

## Decisiones tomadas
- Commits con el email actual de Git. Repo público; datos del dashboard (F5) en repo privado.
- Cloudflare Pages con integración Git (sin claves en GitHub). TS 6. URLs `/<categoría>/<preset>/`.
- Tests de imagen solo en Chromium. Safari no crea WebP: aviso claro. KB = 1000 bytes.
- Cloudflare Web Analytics: sin cookies ni almacenamiento (comprobado en la web publicada, 2026-12-20).
