# Despliegue (F4) — guía paso a paso

Todo con planes gratuitos. Los pasos marcados **(tú)** los haces tú en el navegador con tu cuenta;
nunca hace falta pegar contraseñas ni claves secretas en el chat.
Fuentes: documentación oficial de Cloudflare Pages (build image, headers, git integration,
build configuration, web analytics) e IndexNow (indexnow.org/documentation), consultadas el 2026-12-20.

## 1. Crear el proyecto en Cloudflare Pages (tú) — primer despliegue
1. Entra en el panel de Cloudflare → **Workers & Pages** → **Create application**.
2. Abajo del todo elige **Get started / Continue to Pages** → **Import an existing Git repository**.
   (Cloudflare muestra un aviso recomendando *Workers Builds*: lo ignoramos, usamos **Pages**.)
3. Elige **GitHub**, el repositorio `fabrica-webs-ia` y pulsa **Begin setup**.
4. Rellena **exactamente** así:

| Campo | Valor |
|---|---|
| Project name | `fabrica-webs-ia` |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `pnpm install --frozen-lockfile && pnpm build` |
| Build output directory | `apps/web/dist` |
| Root directory | *(vacío)* |

5. En **Environment variables** añade:

| Variable | Valor | Para qué |
|---|---|---|
| `PNPM_VERSION` | `12.30.1` | la misma versión de pnpm que en local y en la CI |
| `SKIP_DEPENDENCY_INSTALL` | `1` | que Cloudflare no instale por su cuenta (lo hace el build command) |
| `MONETIZATION_ENABLED` | `false` | monetización desactivada |

   La versión de Node (26) la lee del archivo `.node-version` del repositorio.
6. Pulsa **Save and Deploy** y espera a que termine. Copia la dirección que aparece
   (`https://….pages.dev`) y dísela a Claude: si no es `https://fabrica-webs-ia.pages.dev`,
   hay que corregir `factory/site.json` con un PR.
7. Si el build falla, copia las últimas líneas del registro (*build log*) en el chat.

A partir de aquí, cada merge a `main` se publica solo, y cada PR genera una vista previa
(Cloudflare les pone `X-Robots-Tag: noindex` para que Google no las indexe).

## 2. Analítica de visitas (tú)
Proyecto → **Metrics** → **Web Analytics** → **Enable**. Cloudflare añade su script en el
siguiente despliegue. La política de seguridad (CSP) ya permite `static.cloudflareinsights.com`.

## 3. Search Console (tú + Claude)
1. Entra en Google Search Console → **Añadir propiedad** → **Prefijo de la URL** →
   escribe la dirección del paso 1.6 (con `https://` y `/` final).
2. Método **Etiqueta HTML**: copia solo el valor de `content="…"` y dáselo a Claude
   (no es secreto: queda visible en la web). Claude lo pone en `factory/site.json` con un PR.
3. Cuando ese PR esté publicado, pulsa **Verificar**.
4. **Sitemaps** → escribe `sitemap.xml` → **Enviar**.

## 4. IndexNow (Claude, con tu OK)
La clave pública está en `factory/site.json` y se publica en `/<clave>.txt`.
El aviso automático tras cada merge (`.github/workflows/indexnow.yml`) está **desactivado**
hasta que des el OK; entonces Claude activa la variable del repositorio `INDEXNOW_ENABLED=true`.
Prueba sin enviar nada: `node scripts/indexnow.ts HEAD~1 --dry-run`.
