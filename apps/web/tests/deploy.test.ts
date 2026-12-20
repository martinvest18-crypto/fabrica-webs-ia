/** Archivos y reglas de despliegue en Cloudflare Pages, comprobados sobre el build real. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findRoot, loadSite } from '@fabrica/factory';
import { describe, expect, it } from 'vitest';

const dist = join(import.meta.dirname, '..', 'dist');
const site = loadSite(findRoot(import.meta.dirname));
const read = (f: string) => readFileSync(join(dist, f), 'utf8');
const html = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) =>
  f.endsWith('.html'),
);

describe('despliegue', () => {
  it('_headers lleva CSP estricta y cabeceras de seguridad', () => {
    const h = read('_headers');
    expect(h).toMatch(/^\/\*\n {2}Content-Security-Policy: default-src 'self'/);
    expect(h).toContain("object-src 'none'");
    expect(h).toContain("frame-ancestors 'none'");
    expect(h).not.toContain('unsafe-inline');
    expect(h).not.toContain('unsafe-eval');
    expect(h).toContain('X-Content-Type-Options: nosniff');
    // Hosts de Cloudflare Web Analytics observados en la web publicada (script y envío de datos).
    expect(h).toMatch(/script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
    expect(h).toMatch(/connect-src 'self' https:\/\/cloudflareinsights\.com;/);
    expect(h.split('\n').every((l) => l.length <= 2000)).toBe(true);
  });

  it('ningún HTML tiene scripts ni estilos en línea (la CSP los bloquearía)', () => {
    for (const f of html) {
      const page = read(f);
      const scripts = [...page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
      for (const [, attrs = '', body = ''] of scripts) {
        if (attrs.includes('application/ld+json')) continue; // datos, no se ejecutan
        expect(body.trim(), `${f}: script en línea`).toBe('');
        expect(attrs, `${f}: script de otro dominio`).toMatch(/src="\/_astro\//);
      }
      expect(page, `${f}: <style> en línea`).not.toMatch(/<style[\s>]/);
      expect(page, `${f}: atributo style`).not.toMatch(/\sstyle="/);
      expect(page, `${f}: manejador en línea`).not.toMatch(/\son[a-z]+="/);
    }
  });

  it('publica la clave de IndexNow en la raíz', () => {
    expect(site.indexNow.key).toMatch(/^[a-f0-9]{32}$/);
    expect(read(`${site.indexNow.key}.txt`)).toBe(site.indexNow.key);
  });

  it('publica la versión desplegada', () => {
    expect(read('version.txt').trim()).toMatch(/^([a-f0-9]{40}|desconocido)$/);
  });

  it('la verificación de Search Console solo aparece si está configurada', () => {
    const tag = read('index.html').includes('name="google-site-verification"');
    expect(tag).toBe(site.googleSiteVerification !== '');
  });

  it('la página de privacidad existe, no se indexa y está enlazada', () => {
    expect(existsSync(join(dist, 'privacidad', 'index.html'))).toBe(true);
    expect(read('privacidad/index.html')).toContain('content="noindex"');
    expect(read('index.html')).toContain('href="/privacidad/"');
  });
});
