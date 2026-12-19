/**
 * pnpm sources:verify — descarga cada fuente oficial y comprueba que su extracto literal sigue ahí.
 * No forma parte de pnpm check (necesita red). Avisa también de fuentes con más de 1 año.
 */
import { findRoot, loadFactory } from '../packages/factory/src/factory.ts';
import { quoteMatches } from './source-match.ts';

const YEAR = 365 * 24 * 3600 * 1000;
const { sources } = loadFactory(findRoot(import.meta.dirname));
let failed = 0;
for (const s of sources) {
  try {
    const res = await fetch(s.url, { headers: { 'user-agent': 'fabrica-sources-check' } });
    const ok = res.ok && quoteMatches(await res.text(), s.quote);
    const old =
      Date.now() - new Date(s.retrievedAt).getTime() > YEAR ? ' · revisar: más de 1 año' : '';
    console.log(
      `${ok ? '✓' : '✗'} ${s.id}${ok ? '' : ` (HTTP ${res.status} o extracto no encontrado)`}${old}`,
    );
    if (!ok) failed++;
  } catch (e) {
    console.log(`✗ ${s.id} (${(e as Error).message})`);
    failed++;
  }
}
console.log(`${sources.length - failed}/${sources.length} fuentes verificadas`);
process.exitCode = failed ? 1 : 0;
