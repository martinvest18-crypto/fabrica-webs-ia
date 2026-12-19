/**
 * Avisa a IndexNow de las páginas cambiadas en el último despliegue.
 * Uso: node scripts/indexnow.ts <commit-base>   (p. ej. HEAD~1)   Añade --dry-run para solo mostrarlas.
 * Formato según https://www.indexnow.org/documentation (POST JSON con host, key, keyLocation, urlList).
 */
import { execFileSync } from 'node:child_process';
import { changedPaths, findRoot, loadFactory, loadSite } from '../packages/factory/src/index.ts';

const root = findRoot(import.meta.dirname);
const [base = 'HEAD~1'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const dryRun = process.argv.includes('--dry-run');
const site = loadSite(root);

const changed = execFileSync('git', ['diff', '--name-only', base, 'HEAD'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\n')
  .filter(Boolean);
const urls = changedPaths(loadFactory(root), changed).map((p) => new URL(p, site.siteUrl).href);
console.log(`${urls.length} URL(s) para IndexNow`);
if (urls.length === 0 || dryRun) {
  for (const u of urls) console.log(`  ${u}`);
  process.exit(0);
}

const { host } = new URL(site.siteUrl);
const res = await fetch(site.indexNow.endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host,
    key: site.indexNow.key,
    keyLocation: new URL(`/${site.indexNow.key}.txt`, site.siteUrl).href,
    urlList: urls.slice(0, 10_000),
  }),
});
const meaning: Record<number, string> = {
  200: 'recibidas',
  202: 'recibidas; clave pendiente de validar',
  400: 'formato no válido',
  403: 'clave no válida',
  422: 'URLs de otro dominio o clave incorrecta',
  429: 'demasiadas peticiones',
};
console.log(`IndexNow: HTTP ${res.status} (${meaning[res.status] ?? 'respuesta inesperada'})`);
process.exitCode = res.status === 200 || res.status === 202 ? 0 : 1;
