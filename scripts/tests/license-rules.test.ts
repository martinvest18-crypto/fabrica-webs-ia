import { describe, expect, it } from 'vitest';
import { classify, isPatched } from '../license-rules.ts';

describe('reglas de licencias', () => {
  it('acepta las permisivas aprobadas', () => {
    for (const l of [
      'MIT',
      'Apache-2.0',
      'BSD-3-Clause',
      'ISC',
      'BlueOak-1.0.0',
      'CC0-1.0',
      '0BSD',
    ])
      expect(classify(l)).toBe('ok');
  });
  it('MPL-2.0 queda condicionada', () => expect(classify('MPL-2.0')).toBe('mpl'));
  it('bloquea GPL, LGPL, AGPL y licencias desconocidas', () => {
    expect(classify('GPL-3.0-only')).toBe('copyleft');
    expect(classify('LGPL-3.0-or-later')).toBe('copyleft');
    expect(classify('AGPL-3.0')).toBe('copyleft');
    expect(classify('WTFPL')).toBe('unknown');
  });
  it('resuelve expresiones OR y AND', () => {
    expect(classify('(MIT OR GPL-3.0)')).toBe('ok');
    expect(classify('MIT AND LGPL-2.1')).toBe('copyleft');
  });
  it('detecta MPL parcheada', () => {
    expect(
      isPatched('lightningcss', 'patchedDependencies:\n  lightningcss@1.0.0: patches/x.patch', []),
    ).toBe(true);
    expect(isPatched('@scope/pkg', '', ['@scope__pkg@1.0.0.patch'])).toBe(true);
    expect(isPatched('lightningcss', 'packages:\n  - apps/*', [])).toBe(false);
  });
});
