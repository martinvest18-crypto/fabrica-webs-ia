# ROADMAP

Cada fase tiene un **criterio de salida**: no se pasa a la siguiente hasta cumplirlo. Todo con coste cero (ver `CLAUDE.md`).

## F0 — Preparación y cuentas gratuitas
- Instalar Node.js LTS, pnpm y Git en el ordenador.
- Crear (el usuario, con su OK) cuenta gratuita de GitHub y de Cloudflare. Search Console se conecta en F4.
- Crear el repositorio vacío en GitHub.
- **Salida:** `node -v`, `pnpm -v` y `git --version` responden; el repo existe y se puede clonar; cuentas creadas por el usuario.

## F1 — Base anti-fallos
- Monorepo con pnpm + Astro + TypeScript estricto.
- `pnpm check` = lint + typecheck + tests + build, con salida resumida.
- CI en GitHub Actions que ejecuta `pnpm check` en cada PR; protección de `main` (solo por PR).
- Generadores (`pnpm new:tool`, `pnpm new:preset`) que rechazan duplicados.
- Test: con `MONETIZATION_ENABLED=false` el build no contiene scripts publicitarios.
- **Salida:** un PR de prueba pasa la CI en verde; un preset duplicado es rechazado por el generador.

## F2 — Motor, fuentes y SEO técnico
- Motor "herramienta base + presets": esquema validado de preset, página generada a partir del preset.
- Registro de fuentes en `factory/sources/` (URL, fecha, extracto literal) y verificador: sin fuente → `NEEDS_REVIEW` → no se publica.
- Web Workers para el procesamiento pesado.
- SEO técnico: títulos/descripciones únicos, canonical, sitemap.xml, robots.txt, datos estructurados, enlaces internos entre presets.
- **Salida:** una herramienta de ejemplo con 2 presets distintos genera resultados distintos (test con archivos reales); un preset sin fuente queda bloqueado; el sitemap lista solo páginas publicables.

## F3 — Lote base de Imágenes
- Herramientas base de Imágenes del catálogo y sus presets prioritarios.
- Fuentes oficiales guardadas para todo preset que dependa de terceros.
- **Salida:** lote base completo con `pnpm check` en verde, sin páginas en `NEEDS_REVIEW` dentro del lote publicado.

## F4 — Publicación
- Despliegue en Cloudflare Pages (subdominio gratuito) — primer despliegue con OK del usuario.
- Alta y verificación en Google Search Console; envío del sitemap.
- IndexNow para notificar páginas nuevas o cambiadas.
- Analítica sin cookies (p. ej. Cloudflare Web Analytics), sin banner necesario.
- **Salida:** web accesible públicamente, sitemap aceptado en Search Console, IndexNow responde OK, analítica registra visitas.

## F5 — Dashboard privado
- Descarga diaria (GitHub Actions programado) de datos de Search Console y Cloudflare, guardados como datos en el repo privado o artefactos.
- Dashboard privado (no público) con consultas, clics, impresiones, posición y páginas.
- Credenciales como secretos de GitHub, introducidos por el usuario.
- **Salida:** el dashboard muestra datos reales de al menos 7 días seguidos sin intervención manual.

## F6 — Ciclo automático de la fábrica
- A partir de los datos: detectar consultas con impresiones sin página adecuada → proponer presets nuevos.
- Proponer = crear rama + PR con presets generados; investigación de fuentes en subagente.
- El usuario revisa y aprueba el merge.
- **Salida:** al menos un ciclo completo (dato → propuesta → PR verde → publicado → indexado) sin código nuevo, solo datos.

## F7 — Abrir las demás categorías en orden
- PDF → Texto → Redes sociales → Desarrolladores → Documentos → Juegos → E-commerce → Educación → Audio y vídeo.
- Una categoría solo se abre cuando la anterior tiene su lote base publicado.
- **Salida (por categoría):** lote base publicado, CI verde, fuentes completas.

## F8 — Otros idiomas
- Internacionalización (rutas por idioma, hreflang), empezando por el idioma que indiquen los datos.
- Los presets dependientes de país usan fuentes oficiales del país correspondiente.
- **Salida:** primer idioma adicional publicado con hreflang correcto y sin errores en Search Console.

## F9 — Monetización (cuando el usuario decida)
- Solo con OK explícito del usuario: activar `MONETIZATION_ENABLED=true`, elegir proveedor, política de privacidad y consentimiento.
- **Salida:** decisión documentada del usuario; con la bandera desactivada el test sigue garantizando cero scripts publicitarios.
