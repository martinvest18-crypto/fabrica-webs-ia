/** Resumen para el README del repositorio privado: se lee en GitHub, también desde el móvil. */
import { sitemapFacts } from './html.ts';
import { formatMoment, SIN_DATOS, STATE_LABEL, type View } from './view.ts';

/** Escapa todo signo de puntuación: una consulta de búsqueda no puede colar enlaces ni formato. */
export const md = (s: string) =>
  s.replace(/\s+/g, ' ').replace(/[!-/:-@[-`{-~]/g, (c) => (c === '<' ? '&lt;' : `\\${c}`));

const row = (cells: string[]) => `| ${cells.join(' | ')} |`;

export function renderMarkdown(v: View): string {
  const tag = v.simulated ? ' (SIMULADO)' : '';
  const out: string[] = [
    `# Dashboard privado${tag}`,
    '',
    `Última recogida: ${v.updatedAt ? formatMoment(v.updatedAt) : SIN_DATOS}. Versión con gráficos: descarga \`dashboard.html\` y ábrelo.`,
    '',
  ];
  if (v.simulated) out.push('> **SIMULADO:** todos los datos son inventados.', '');
  for (const a of v.alerts) {
    out.push(`> **${a.level === 'critica' ? '🔴 ALERTA' : '🟠 Aviso'}: ${md(a.title)}**${tag}  `);
    out.push(`> ${md(a.detail)}`, '');
  }
  out.push(`## Sitemap en Search Console${tag}`, '');
  if (!v.sitemaps?.length) out.push(`**${SIN_DATOS}** · ${md(v.sitemapNote)}`, '');
  for (const s of v.sitemaps ?? []) {
    out.push(`**${md(STATE_LABEL[s.state])}**`, '');
    out.push(...sitemapFacts(s).map(([k, val]) => `- ${k}: ${md(val)}`), '');
  }
  out.push(
    `## Últimos 28 días${tag}`,
    '',
    row(['Dato', 'Valor', 'Nota']),
    row(['---', '---', '---']),
  );
  out.push(...v.tiles.map((t) => row([t.label, t.value ?? SIN_DATOS, md(t.note)])), '');
  for (const t of v.tables) {
    out.push(`## ${t.title}${tag}`, '');
    if (t.rows.length === 0) {
      out.push(`**${SIN_DATOS}** · ${md(t.empty)}`, '');
      continue;
    }
    out.push(`Periodo: ${t.period}`, '', row(t.columns), row(t.columns.map(() => '---')));
    out.push(...t.rows.slice(0, 10).map((r) => row(r.map(md))), '');
  }
  return `${out.join('\n').trimEnd()}\n`;
}
