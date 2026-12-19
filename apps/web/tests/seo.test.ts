import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATEGORIES, findRoot, loadFactory, publishablePresets } from '@fabrica/factory';
import { describe, expect, it } from 'vitest';

const dist = join(import.meta.dirname, '..', 'dist');
const root = findRoot(import.meta.dirname);
const factory = loadFactory(root);
const { siteUrl } = JSON.parse(readFileSync(join(root, 'factory', 'site.json'), 'utf8'));
const abs = (path: string) => new URL(path, siteUrl).href;

const htmlFiles = existsSync(dist)
  ? readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'))
  : [];
const pages = htmlFiles.map((file) => {
  const html = readFileSync(join(dist, file), 'utf8');
  const path = `/${file.replace(/index\.html$/, '')}`;
  const pick = (re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);
  return {
    file,
    path,
    html,
    titles: pick(/<title>([^<]*)<\/title>/g),
    descriptions: pick(/<meta name="description" content="([^"]*)"/g),
    canonicals: pick(/<link rel="canonical" href="([^"]*)"/g),
    h1: pick(/<h1[^>]*>([\s\S]*?)<\/h1>/g),
    noindex: html.includes('<meta name="robots" content="noindex"'),
  };
});
const indexable = pages.filter((p) => !p.noindex);
const sitemap = existsSync(join(dist, 'sitemap.xml'))
  ? readFileSync(join(dist, 'sitemap.xml'), 'utf8')
  : '';
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

describe('SEO técnico del build', () => {
  it('hay páginas construidas', () => expect(indexable.length).toBeGreaterThan(0));

  it('cada página: lang="es", un título, una descripción y un h1', () => {
    for (const p of pages) {
      expect(p.html, p.file).toContain('<html lang="es"');
      expect(p.titles, p.file).toHaveLength(1);
      expect(p.descriptions, p.file).toHaveLength(1);
      expect(p.h1, p.file).toHaveLength(1);
    }
  });

  it('títulos y descripciones únicos entre páginas', () => {
    const titles = pages.map((p) => p.titles[0]);
    const descriptions = pages.map((p) => p.descriptions[0]);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it('cada página indexable tiene canonical a su propia URL', () => {
    for (const p of indexable) expect(p.canonicals, p.file).toEqual([abs(p.path)]);
  });

  it('el sitemap lista exactamente las páginas indexables', () => {
    expect([...sitemapUrls].sort()).toEqual(indexable.map((p) => abs(p.path)).sort());
  });

  it('el sitemap incluye los presets publicables y ninguno sin publicar', () => {
    const toolCat = (id: string) => factory.tools.find((t) => t.id === id)?.category;
    const url = (slug: string, tool: string) => abs(`/${toolCat(tool)}/${slug}/`);
    const published = publishablePresets(factory);
    for (const p of published) expect(sitemapUrls).toContain(url(p.slug, p.tool));
    for (const p of factory.presets.filter((x) => !published.includes(x)))
      expect(sitemapUrls).not.toContain(url(p.slug, p.tool));
  });

  it('categorías sin presets publicados no generan página', () => {
    const toolCat = (id: string) => factory.tools.find((t) => t.id === id)?.category;
    const withPresets = new Set(publishablePresets(factory).map((p) => toolCat(p.tool)));
    for (const c of CATEGORIES)
      expect(existsSync(join(dist, c.id, 'index.html')), c.id).toBe(withPresets.has(c.id));
  });

  it('robots.txt apunta al sitemap y la 404 no se indexa', () => {
    expect(readFileSync(join(dist, 'robots.txt'), 'utf8')).toContain(
      `Sitemap: ${abs('/sitemap.xml')}`,
    );
    expect(pages.find((p) => p.file === '404.html')?.noindex).toBe(true);
  });

  it('las páginas de herramienta llevan datos estructurados válidos', () => {
    for (const p of publishablePresets(factory)) {
      const page = pages.find((x) => x.path.endsWith(`/${p.slug}/`));
      const blocks = [
        ...(page?.html ?? '').matchAll(
          /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
        ),
      ].map((m) => JSON.parse(m[1] ?? '{}'));
      expect(blocks.map((b) => b['@type'])).toEqual(['WebApplication', 'BreadcrumbList']);
      expect(page?.html).toContain('data-tool-runner');
    }
  });

  it('ningún enlace interno apunta a una página inexistente', () => {
    for (const p of pages)
      for (const [, href] of p.html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
        const target = href?.endsWith('/')
          ? join(dist, href, 'index.html')
          : join(dist, href ?? '');
        expect(existsSync(target), `${p.file} → ${href}`).toBe(true);
      }
  });
});
