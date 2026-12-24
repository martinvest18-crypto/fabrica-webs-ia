import { describe, expect, it } from 'vitest';
import { demoSnapshots } from '../src/demo.ts';
import { chart, niceMax, renderHtml } from '../src/html.ts';
import { renderMarkdown } from '../src/markdown.ts';
import type { SearchData, Snapshot } from '../src/types.ts';
import { buildView } from '../src/view.ts';
import { entry, snap, unread, withSitemaps } from './helpers.ts';

const now = new Date('2026-12-23T08:00:00Z');
const html = (s: Snapshot[]) => renderHtml(buildView(s, now));
const markdown = (s: Snapshot[]) => renderMarkdown(buildView(s, now));
const count = (text: string, part: string) => text.split(part).length - 1;

const search = (over: Partial<SearchData> = {}): Snapshot['search'] => ({
  status: 'ok',
  data: {
    startDate: '2026-11-25',
    endDate: '2026-12-22',
    days: [],
    queries: [],
    pages: [],
    ...over,
  },
});

describe('sin datos', () => {
  it('sin recogidas, sin conectar o con la API vacía: "sin datos", ningún cero', () => {
    for (const snaps of [[], [snap('2026-12-23')], [snap('2026-12-23', { search: search() })]]) {
      const view = buildView(snaps, now);
      expect(view.tiles.map((t) => t.value)).toEqual(Array(6).fill(null));
      expect(view.series.flatMap((s) => s.points).every((p) => p.value === null)).toBe(true);
      expect(html(snaps)).not.toContain('class="value"');
      expect(count(html(snaps), '<p class="empty">sin datos</p>')).toBe(13);
      expect(markdown(snaps)).toContain('| Clics en Google | sin datos |');
    }
  });

  it('un cero real sí se muestra como 0, con los días que tienen datos', () => {
    const days = [{ date: '2026-12-20', clicks: 0, impressions: 3, position: 41.3 }];
    const view = buildView([snap('2026-12-23', { search: search({ days }) })], now);
    expect(view.tiles[0]).toEqual({
      label: 'Clics en Google',
      value: '0',
      note: '1 de 28 días con datos',
    });
    expect(view.tiles[3]?.value).toBe('41,3');
  });

  it('un hueco corta la línea del gráfico en lugar de bajar a cero', () => {
    const values = [4, 4, null, 4, 4];
    const points = values.map((value, i) => ({ date: `2026-12-0${i + 1}`, value }));
    const path = /<path d="([^"]+)"/.exec(chart({ id: 'x', title: 'X', points }))?.[1] ?? '';
    expect(count(path, 'M')).toBe(2);
    expect(path).not.toContain(' 100.00');
  });
});

describe('datos simulados', () => {
  it('cada tarjeta, el título y el resumen llevan la marca SIMULADO', () => {
    const page = html(demoSnapshots(now));
    expect(count(page, 'class="sim"')).toBe(count(page, 'class="card'));
    expect(page).toContain('<title>SIMULADO');
    const headings = markdown(demoSnapshots(now))
      .split('\n')
      .filter((l) => l.startsWith('#'));
    expect(headings.every((h) => h.endsWith('(SIMULADO)'))).toBe(true);
  });

  it('con datos reales no aparece la marca', () => {
    expect(html([withSitemaps('2026-12-23', entry())])).not.toContain('SIMULADO');
  });
});

describe('sitemap y alertas', () => {
  it('muestra estado, última lectura y páginas descubiertas', () => {
    const page = html([withSitemaps('2026-12-23', entry())]);
    expect(page).toContain('Correcto');
    expect(page).toContain('<dt>Páginas descubiertas</dt><dd>27</dd>');
    expect(page).toMatch(/<dt>Última lectura de Google<\/dt><dd>21 dic 2026/);
    expect(page).not.toContain('role="alert"');
  });

  it('la alerta sale arriba en la página y en el resumen', () => {
    const snaps = [withSitemaps('2026-12-23', unread({ lastSubmitted: '2026-12-18T00:00:00Z' }))];
    expect(html(snaps)).toContain('El sitemap lleva más de 4 días con error');
    expect(markdown(snaps)).toContain('🔴 ALERTA');
  });

  it('si falla la última recogida, avisa y conserva los datos anteriores', () => {
    const failed = snap('2026-12-23', { sitemaps: { status: 'error', reason: 'HTTP 500' } });
    const view = buildView([withSitemaps('2026-12-22', entry()), failed], now);
    expect(view.sitemaps?.[0]?.state).toBe('correcto');
    expect(view.alerts).toMatchObject([{ level: 'aviso' }]);
  });
});

describe('seguridad', () => {
  const evil = '<img src=x onerror=alert(1)> | [clic](https://malo.test) `x`';
  const snaps = [
    snap('2026-12-23', {
      search: search({ queries: [{ key: evil, clicks: 1, impressions: 2, position: 1 }] }),
    }),
  ];

  it('una consulta maliciosa no se convierte en HTML ni en enlaces', () => {
    expect(html(snaps)).not.toContain('<img');
    expect(html(snaps)).toContain('&lt;img src=x');
    const line =
      markdown(snaps)
        .split('\n')
        .find((l) => l.includes('onerror')) ?? '';
    expect(line).not.toContain('<img');
    expect(line).not.toMatch(/(^|[^\\])\[clic/);
    expect(line.match(/(?<!\\)\|/g)).toHaveLength(6); // la tabla sigue teniendo 5 columnas
  });

  it('el HTML no carga nada de fuera', () => {
    const page = html(demoSnapshots(now));
    expect(page).toContain("default-src 'none'");
    expect(page).not.toMatch(/\s(src|href)=/);
  });
});

it('el eje usa números limpios', () => {
  expect([0, 1, 3, 9, 12, 80, 410].map(niceMax)).toEqual([2, 2, 4, 10, 20, 100, 1000]);
});
