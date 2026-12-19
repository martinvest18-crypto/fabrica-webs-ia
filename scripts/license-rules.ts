/** Reglas de licencias (CLAUDE.md §6). */
export type Verdict = 'ok' | 'mpl' | 'copyleft' | 'unknown';

const PERMISSIVE = /^(MIT|Apache-2\.0|BSD|BSD-[23]-Clause|0BSD|ISC|BlueOak-1\.0\.0|CC0-1\.0)$/i;
const MPL = /^MPL-2\.0$/i;
const COPYLEFT = /^(A|L)?GPL/i;

function single(id: string): Verdict {
  if (PERMISSIVE.test(id)) return 'ok';
  if (MPL.test(id)) return 'mpl';
  if (COPYLEFT.test(id)) return 'copyleft';
  return 'unknown';
}

const RANK: Verdict[] = ['ok', 'mpl', 'copyleft', 'unknown'];
const worst = (vs: Verdict[]) =>
  vs.reduce((a, b) => (RANK.indexOf(b) > RANK.indexOf(a) ? b : a), 'ok');
const best = (vs: Verdict[]) =>
  vs.reduce((a, b) => (RANK.indexOf(b) < RANK.indexOf(a) ? b : a), 'unknown');

/** Expresiones SPDX: con OR basta la mejor opción; con AND cuenta la peor parte. */
export function classify(expr: string): Verdict {
  const alternatives = expr.replace(/[()]/g, '').split(/\s+OR\s+/i);
  return best(
    alternatives.map((alt) => worst(alt.split(/\s+AND\s+/i).map((p) => single(p.trim())))),
  );
}

export interface Approval {
  name: string;
  license: string;
  reason: string;
  approvedAt: string;
}

/** Un paquete MPL está modificado si tiene parche de pnpm o archivo en patches/. */
export function isPatched(name: string, configText: string, patchFiles: string[]): boolean {
  const flat = name.replace('/', '__');
  return (
    (/patchedDependencies/.test(configText) && configText.includes(`${name}@`)) ||
    patchFiles.some((f) => f.startsWith(`${flat}@`) || f.startsWith(`${flat}.`))
  );
}
