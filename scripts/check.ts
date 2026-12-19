/**
 * pnpm check: lint → tipos → factory → build → tests → licencias.
 * Muestra una línea por paso; si un paso falla, solo las últimas líneas de su salida.
 */
import { spawnSync } from 'node:child_process';

const node = process.execPath;
const steps: { name: string; cmd: string; args: string[]; env?: Record<string, string> }[] = [
  { name: 'lint', cmd: 'pnpm', args: ['exec', 'biome', 'check', '.'] },
  {
    name: 'tipos (ts)',
    cmd: 'pnpm',
    args: ['exec', 'tsc', '-p', 'tsconfig.json', '--pretty', 'false'],
  },
  { name: 'tipos (astro)', cmd: 'pnpm', args: ['--filter', 'web', 'exec', 'astro', 'check'] },
  { name: 'factory', cmd: node, args: ['packages/factory/src/cli.ts', 'validate'] },
  {
    name: 'build',
    cmd: 'pnpm',
    args: ['--filter', 'web', 'build'],
    env: { MONETIZATION_ENABLED: 'false' },
  },
  { name: 'tests', cmd: 'pnpm', args: ['exec', 'vitest', 'run'] },
  { name: 'licencias', cmd: node, args: ['scripts/licenses.ts'] },
];

const TAIL = 40;
let failed = 0;
const start = Date.now();
for (const s of steps) {
  const t0 = Date.now();
  const r = spawnSync(s.cmd, s.args, {
    encoding: 'utf8',
    env: { ...process.env, ...s.env, FORCE_COLOR: '0', CI: process.env.CI ?? '1' },
    maxBuffer: 64 * 1024 * 1024,
  });
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  if (r.status === 0) {
    console.log(`✓ ${s.name} (${secs}s)`);
    continue;
  }
  failed++;
  console.log(`✗ ${s.name} (${secs}s)`);
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? String(r.error) : ''}`
    .trim()
    .split('\n');
  console.log(
    out
      .slice(-TAIL)
      .map((l) => `    ${l}`)
      .join('\n'),
  );
  if (s.name === 'build') break; // sin build, los tests no tienen sentido
}
const total = ((Date.now() - start) / 1000).toFixed(1);
console.log(
  failed
    ? `\n✗ pnpm check: ${failed} paso(s) fallido(s) (${total}s)`
    : `\n✓ pnpm check en verde (${total}s)`,
);
process.exitCode = failed ? 1 : 0;
