# Dashboard privado (F5) — guía paso a paso

Todo gratis. El código está en este repositorio público (`apps/dashboard`); **los datos y las claves,
nunca**: van en un repositorio privado. Una clave no se pega jamás en el chat ni en un archivo del código.
Fuentes: documentación oficial de Search Console API, Google Cloud IAM, Cloudflare y GitHub (2026-12-23).
Los nombres de los botones pueden cambiar un poco según el idioma del panel.

## Cómo funciona
1. Cada mañana, GitHub Actions pide los datos a Google y Cloudflare y los guarda en el repositorio privado.
2. Allí actualiza `README.md` (resumen que se lee en GitHub, también en el móvil) y `dashboard.html`
   (con gráficos: se descarga y se abre con doble clic).
3. Si el sitemap lleva más de 4 días con error, abre una *issue* asignada a ti; se cierra sola al arreglarse.
4. Si falla una fuente, la ejecución sale en rojo y el motivo aparece en el dashboard.

Lo que no se sabe sale como **sin datos**, nunca como cero. Los datos de prueba salen como **SIMULADO**.
Para verlo ya con datos de prueba: `pnpm dashboard:demo` (crea `apps/dashboard/salida/demo/dashboard.html`).

## Paso 1 · Repositorio privado (Claude, con tu OK)
Claude crea `fabrica-webs-ia-datos` como **privado** y copia `apps/dashboard/plantilla/diario.yml` en
`.github/workflows/diario.yml`.

## Paso 2 · Clave de Google (tú)
1. Entra en https://console.cloud.google.com con la misma cuenta de Search Console y crea un proyecto
   (**Create project**), por ejemplo `fabrica-dashboard`. No actives la facturación: esta API es gratis.
2. Con ese proyecto elegido, busca **Google Search Console API** en la biblioteca de APIs y pulsa **Enable**.
3. **IAM & Admin → Service Accounts → Create service account**. Nombre: `dashboard`. Pulsa **Done**
   sin darle ningún rol (son opcionales y no hacen falta).
4. Pulsa el correo de la cuenta creada → pestaña **Keys → Add key → Create new key → JSON → Create**.
   Se descarga un archivo: es la clave. Solo se puede descargar una vez y no se comparte con nadie.
5. Copia el **correo** de la cuenta de servicio (acaba en `.iam.gserviceaccount.com`).
6. En Search Console: **Ajustes → Usuarios y permisos → Añadir usuario**, pega ese correo y elige
   **acceso restringido** (solo lectura).

## Paso 3 · Clave de Cloudflare (tú)
1. En el panel de Cloudflare abre **Manage account → Account API tokens → Create Token** y, en
   *Custom token*, **Get started**.
2. Nombre: `dashboard`. Permiso: **Account · Account Analytics · Read**. Ninguno más.
3. **Continue to summary → Create Token** y copia el token: solo se muestra una vez.
4. El ID de la cuenta son los 32 caracteres que aparecen en la dirección del panel:
   `dash.cloudflare.com/ESTOS-32-CARACTERES/…`

## Paso 4 · Guardar las claves en GitHub Secrets (tú)
En el repositorio **privado**: **Settings → Secrets and variables → Actions → New repository secret**.

| Name | Secret |
|---|---|
| `GSC_SERVICE_ACCOUNT` | el contenido completo del archivo JSON (ábrelo con un editor de texto y cópialo todo) |
| `CLOUDFLARE_API_TOKEN` | el token del paso 3 |
| `CLOUDFLARE_ACCOUNT_ID` | los 32 caracteres del paso 3 |

Después borra el archivo JSON de Descargas y vacía la papelera.

## Paso 5 · Primera recogida
Repositorio privado → **Actions → Recogida diaria → Run workflow**. En un minuto se actualiza el `README.md`.
Avisa a Claude: comprobará la consulta de Cloudflare, cuyos campos exactos no están en su documentación.

## Qué significa el estado del sitemap
| Dashboard | Cuándo sale |
|---|---|
| Correcto | Google lo ha leído y no tiene errores |
| Pendiente de procesar | Google lo ha leído y aún no lo ha procesado |
| Error: … tiene errores | Google lo ha leído y encontró errores |
| Error: … no ha podido leerlo | La API no da fecha de última lectura (en Search Console: "No se ha podido obtener") |

`sitemap.xml` y `sitemap.xml?v=2` cuentan como el mismo sitemap: vale el envío con mejor estado, y reenviarlo
no pone a cero los días con problema.
