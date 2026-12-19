import { defineConfig, passthroughImageService } from 'astro/config';

// Web 100 % estática: sin servidor (regla de coste cero).
// Sin sharp (licencia LGPL): Astro no optimiza imágenes en el build.
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  image: { service: passthroughImageService() },
});
