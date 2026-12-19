import { readFileSync } from 'node:fs';
import { defineConfig, passthroughImageService } from 'astro/config';

const { siteUrl } = JSON.parse(
  readFileSync(new URL('../../factory/site.json', import.meta.url), 'utf8'),
);

// Web 100 % estática: sin servidor (regla de coste cero).
// Sin sharp (licencia LGPL): Astro no optimiza imágenes en el build.
export default defineConfig({
  site: siteUrl,
  output: 'static',
  trailingSlash: 'always',
  image: { service: passthroughImageService() },
});
