import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMonetizationFlag } from '../src/monetization.ts';
import { scanDir, scanText } from './ad-scan.ts';

const dist = join(import.meta.dirname, '..', 'dist');

describe('monetización desactivada', () => {
  it('solo "true" exacto la activa', () => {
    for (const v of [undefined, '', 'false', 'TRUE', '1', 'yes', ' true']) {
      expect(parseMonetizationFlag(v)).toBe(false);
    }
    expect(parseMonetizationFlag('true')).toBe(true);
  });

  it('el detector encuentra scripts publicitarios (control positivo)', () => {
    expect(
      scanText('<script async src="https://pagead2.googlesyndication.com/x.js"></script>'),
    ).not.toEqual([]);
    expect(scanText('<ins class="adsbygoogle"></ins>')).not.toEqual([]);
    expect(scanText('<script type="module" src="/_astro/a.js"></script>')).toEqual([]);
  });

  it('el build no contiene ningún script publicitario ni externo', () => {
    expect(
      existsSync(dist),
      'Falta apps/web/dist: ejecuta "pnpm check" o "pnpm build" antes de los tests.',
    ).toBe(true);
    expect(readdirSync(dist).length).toBeGreaterThan(0);
    expect(scanDir(dist)).toEqual([]);
  });
});
