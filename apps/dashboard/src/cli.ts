/**
 * Dashboard privado. Uso: node apps/dashboard/src/cli.ts <orden> [--datos dir] [--salida dir]
 *   recoger    pide los datos del día y los guarda (credenciales por variables de entorno)
 *   generar    crea dashboard.html y README.md con lo guardado
 *   alerta     escribe alerta.md y muestra: activa | resuelta | desconocida
 *   verificar  termina con error si falló alguna fuente en la última recogida
 *   demo       genera el dashboard con datos SIMULADOS
 * Se ejecuta sin instalar dependencias; por eso importa la configuración por ruta relativa.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { findRoot, loadSite } from '../../../packages/factory/src/index.ts';
import { collect } from './collect.ts';
import { demoSnapshots } from './demo.ts';
import { renderHtml } from './html.ts';
import { renderMarkdown } from './markdown.ts';
import { loadSnapshots, saveSnapshot } from './store.ts';
import type { Snapshot } from './types.ts';
import { buildView } from './view.ts';

const home = join(import.meta.dirname, '..');
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { datos: { type: 'string' }, salida: { type: 'string' } },
});
const dataDir = resolve(values.datos ?? join(home, 'datos'));
const outDir = resolve(values.salida ?? join(home, 'salida'));
const now = new Date();

function write(dir: string, snapshots: Snapshot[]) {
  const view = buildView(snapshots, now);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'dashboard.html'), renderHtml(view));
  writeFileSync(join(dir, 'README.md'), renderMarkdown(view));
  console.log(`Dashboard creado: ${join(dir, 'dashboard.html')}`);
}

const SOURCES = { sitemaps: 'Sitemap', search: 'Búsqueda', visits: 'Visitas' } as const;

const commands: Record<string, () => void | Promise<void>> = {
  async recoger() {
    const { siteUrl } = loadSite(findRoot(import.meta.dirname));
    const snapshot = await collect(
      siteUrl,
      {
        gscServiceAccount: process.env.GSC_SERVICE_ACCOUNT,
        cloudflareToken: process.env.CLOUDFLARE_API_TOKEN,
        cloudflareAccountId: process.env.CLOUDFLARE_ACCOUNT_ID,
      },
      now,
    );
    const saved = saveSnapshot(dataDir, snapshot);
    for (const [key, name] of Object.entries(SOURCES) as [keyof typeof SOURCES, string][]) {
      const b = saved[key];
      console.log(`${name}: ${b.status === 'ok' ? 'ok' : `${b.status} · ${b.reason}`}`);
    }
  },
  generar: () => write(outDir, loadSnapshots(dataDir)),
  alerta() {
    const { alerts, sitemaps } = buildView(loadSnapshots(dataDir), now);
    const critical = alerts.filter((a) => a.level === 'critica');
    mkdirSync(outDir, { recursive: true });
    writeFileSync(
      join(outDir, 'alerta.md'),
      critical.map((a) => `**${a.title}**\n\n${a.detail}\n`).join('\n'),
    );
    // Sin datos del sitemap no se puede decir que el problema esté resuelto.
    if (critical.length > 0) console.log('activa');
    else console.log(sitemaps?.some((s) => s.state === 'correcto') ? 'resuelta' : 'desconocida');
  },
  verificar() {
    const last = loadSnapshots(dataDir).at(-1);
    const failed = last
      ? Object.keys(SOURCES).filter((k) => last[k as keyof typeof SOURCES].status === 'error')
      : [];
    if (failed.length === 0) return;
    console.log(`Fuentes con error: ${failed.join(', ')}. El motivo está en el dashboard.`);
    process.exitCode = 1;
  },
  demo: () => write(join(outDir, 'demo'), demoSnapshots(now)),
};

const command = commands[positionals[0] ?? ''];
if (command) await command();
else {
  console.log(`Órdenes: ${Object.keys(commands).join(', ')}`);
  process.exitCode = 1;
}
