import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, passthroughImageService } from 'astro/config';

const site = JSON.parse(readFileSync(new URL('../../factory/site.json', import.meta.url), 'utf8'));

/**
 * Cabeceras de Cloudflare Pages (archivo _headers). La CSP solo permite código propio y,
 * para la analítica de Cloudflare, su script y su punto de recogida (docs de Web Analytics).
 * Los despliegues de vista previa ya llevan X-Robots-Tag: noindex por defecto en Pages.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "worker-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "img-src 'self' data: blob:",
  "style-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const HEADERS = `/*
  Content-Security-Policy: ${CSP}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin

/_astro/*
  Cache-Control: public, max-age=31536000, immutable
`;

function commitSha() {
  if (process.env.CF_PAGES_COMMIT_SHA) return process.env.CF_PAGES_COMMIT_SHA;
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'desconocido';
  }
}

/** Archivos de despliegue: _headers, clave de IndexNow y versión publicada (para saber cuándo avisar). */
function deployFiles() {
  return {
    name: 'deploy-files',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        writeFileSync(join(out, '_headers'), HEADERS);
        writeFileSync(join(out, `${site.indexNow.key}.txt`), site.indexNow.key);
        writeFileSync(join(out, 'version.txt'), `${commitSha()}\n`);
      },
    },
  };
}

// Web 100 % estática: sin servidor (regla de coste cero).
// Sin sharp (licencia LGPL): Astro no optimiza imágenes en el build.
// Sin scripts ni estilos en línea, para que la CSP pueda ser estricta.
export default defineConfig({
  site: site.siteUrl,
  output: 'static',
  trailingSlash: 'always',
  image: { service: passthroughImageService() },
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [deployFiles()],
});
