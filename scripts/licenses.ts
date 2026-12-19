/**
 * Comprueba las licencias de todas las dependencias (reglas en scripts/license-rules.ts).
 * Copyleft solo pasa si el usuario lo aprobó en factory/licenses-allow.json.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { type Approval, classify, isPatched } from './license-rules.ts';

const read = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const approvals: Approval[] = JSON.parse(read('factory/licenses-allow.json') || '[]');
const configText = read('pnpm-workspace.yaml') + read('package.json');
const patchFiles = existsSync('patches') ? readdirSync('patches') : [];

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
const mpl: string[] = [];
let total = 0;
for (const [license, pkgs] of Object.entries(byLicense)) {
  total += pkgs.length;
  const verdict = classify(license);
  for (const { name } of pkgs) {
    if (verdict === 'mpl') {
      if (isPatched(name, configText, patchFiles))
        errors.push(`${name} (${license}): MPL modificada, no permitida`);
      else mpl.push(name);
    } else if (verdict === 'copyleft') {
      if (!approvals.some((a) => a.name === name))
        errors.push(`${name} (${license}): copyleft sin OK del usuario`);
    } else if (verdict === 'unknown') {
      errors.push(`${name} (${license}): licencia sin revisar`);
    }
  }
}
console.log(`${total} paquetes revisados · MPL sin modificar: ${mpl.length}`);
if (errors.length) {
  console.error(`Licencias bloqueadas:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
