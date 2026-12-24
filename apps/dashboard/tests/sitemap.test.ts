import { describe, expect, it } from 'vitest';
import { entryState, sitemapStatuses } from '../src/sitemap.ts';
import type { Snapshot } from '../src/types.ts';
import { entry, SITE, snap, unread, withSitemaps } from './helpers.ts';

const one = (snaps: Snapshot[], now: string) => {
  const list = sitemapStatuses(snaps, new Date(now));
  expect(list).toHaveLength(1);
  return list?.[0] as NonNullable<typeof list>[number];
};

describe('estado del sitemap', () => {
  it('distingue correcto, pendiente, con errores y sin leer', () => {
    expect(entryState(entry())).toBe('correcto');
    expect(entryState(entry({ isPending: true }))).toBe('pendiente');
    expect(entryState(entry({ errors: 2 }))).toBe('con-errores');
    expect(entryState(unread())).toBe('sin-leer');
  });

  it('sin recogidas o sin conexión devuelve null (sin datos), no "correcto"', () => {
    expect(sitemapStatuses([], new Date())).toBeNull();
    expect(sitemapStatuses([snap('2026-12-23')], new Date())).toBeNull();
  });

  it('sitemap.xml y sitemap.xml?v=2 son el mismo: cuenta el envío con mejor estado', () => {
    const v2 = { path: `${SITE}/sitemap.xml?v=2`, lastSubmitted: '2026-12-23T20:00:00Z' };
    const s = one([withSitemaps('2026-12-26', unread(), entry(v2))], '2026-12-26T08:00:00Z');
    expect(s.url).toBe(`${SITE}/sitemap.xml`);
    expect(s.state).toBe('correcto');
    expect(s.alert).toBe(false);
    expect(s.entries).toHaveLength(2);
  });
});

describe('alerta de más de 4 días', () => {
  it('cuenta desde el envío si Google nunca lo ha leído; 4 días justos no bastan', () => {
    const snaps = [withSitemaps('2026-12-23', unread())];
    expect(one(snaps, '2026-12-24T00:10:00.000Z')).toMatchObject({ problemDays: 4, alert: false });
    expect(one(snaps, '2026-12-24T00:10:01.000Z')).toMatchObject({ problemDays: 4, alert: true });
  });

  it('reenviarlo con ?v=2 no pone el contador a cero', () => {
    const v2 = unread({ path: `${SITE}/sitemap.xml?v=2`, lastSubmitted: '2026-12-23T20:00:00Z' });
    const snaps = [withSitemaps('2026-12-22', unread()), withSitemaps('2026-12-25', v2)];
    const s = one(snaps, '2026-12-25T07:23:00Z');
    expect(s.problemSince).toBe('2026-12-20T00:10:00.000Z');
    expect(s.alert).toBe(true);
  });

  it('una lectura correcta corta la cuenta; un día sin datos no', () => {
    const bad = (d: string) => withSitemaps(d, entry({ errors: 1 }));
    const cut = [bad('2026-12-20'), withSitemaps('2026-12-22', entry()), bad('2026-12-23')];
    expect(one(cut, '2026-12-26T00:00:00Z')).toMatchObject({ problemDays: 2, alert: false });
    const gap = [
      bad('2026-12-20'),
      snap('2026-12-22', { sitemaps: { status: 'error', reason: 'HTTP 500' } }),
      bad('2026-12-25'),
    ];
    expect(one(gap, '2026-12-25T08:00:00Z')).toMatchObject({ problemDays: 5, alert: true });
  });

  it('un envío antiguo sin leer no cuenta si después hubo una lectura correcta', () => {
    const snaps = [
      withSitemaps('2026-12-24', unread(), entry({ path: `${SITE}/sitemap.xml?v=2` })),
      withSitemaps('2026-12-28', unread()),
    ];
    expect(one(snaps, '2026-12-28T08:00:00Z').alert).toBe(false);
  });
});
