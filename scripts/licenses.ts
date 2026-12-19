/**
 * Licencias de todas las dependencias (CLAUDE.md §6).
 * - MIT, Apache-2.0, BSD-*: permitidas.
 * - GPL, LGPL, AGPL: error salvo que el paquete esté en factory/licenses-allow.json (OK del usuario).
 * - Otras: aviso, para revisarlas.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const ALLOWED = /^(MIT|Apache-2\.0|BSD-[23]-Clause|0BSD|BSD)$/i;
const COPYLEFT = /(^|[^A-Z])(A|L)?GPL/i;

export function licenseOk(expr: string): 'ok' | 'copyleft' | 'other' {
  const alternatives = expr.replace(/[()]/g, '').split(/\s+OR\s+/i);
  const verdicts = alternatives.map((alt) => {
    const parts = alt.split(/\s+AND\s+/i).map((p) => p.trim());
    if (parts.every((p) => ALLOWED.test(p))) return 'ok';
    if (parts.some((p) => COPYLEFT.test(p))) return 'copyleft';
    return 'other';
  });
  if (verdicts.includes('ok')) return 'ok';
  return verdicts.includes('other') ? 'other' : 'copyleft';
}

const allowFile = 'factory/licenses-allow.json';
const allow: string[] = existsSync(allowFile) ? JSON.parse(readFileSync(allowFile, 'utf8')) : [];

const r = spawnSync('pnpm', ['licenses', 'list', '--json', '-r'], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});
if (r.status !== 0) {
  console.error(`No se pudo listar licencias:\n${r.stderr}`);
  process.exit(1);
}
const byLicense = JSON.parse(r.stdout) as Record<string, { name: string }[]>;
const errors: string[] = [];
const warnings = new Map<string, number>();
let total = 0;
for (const [license, pkgs] of Object.entries(byLicense)) {
  total += pkgs.length;
  const v = licenseOk(license);
  if (v === 'copyleft') {
    for (const p of pkgs) if (!allow.includes(p.name)) errors.push(`${p.name} (${license})`);
  } else if (v === 'other') {
    warnings.set(license, pkgs.length);
  }
}
const warnText = [...warnings].map(([l, n]) => `${l}×${n}`).join(', ');
console.log(`${total} paquetes revisados${warnText ? ` · a revisar: ${warnText}` : ''}`);
if (errors.length) {
  console.error(`Licencias copyleft sin OK del usuario:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
