/** Dashboard en un único archivo HTML, sin nada externo: se abre con doble clic. */
import { ALERT_DAYS, type SitemapState, type SitemapStatus } from './sitemap.ts';
import {
  formatDay,
  formatMoment,
  type Series,
  SIN_DATOS,
  STATE_LABEL,
  type Table,
  type View,
  WINDOW,
} from './view.ts';

/** Las consultas de búsqueda las escribe cualquiera: todo texto pasa por aquí. */
export const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string,
  );

const CSS = `
:root{color-scheme:light;--page:#f6f6f5;--surface:#fff;--ink:#191919;--ink2:#666;--line:#e4e4e2;--series:#257de0;--good:#0aac23;--warning:#fbb315;--critical:#dc3c3d}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--page:#101010;--surface:#191919;--ink:#efefef;--ink2:#9c9c9c;--line:#333;--series:#338ced}}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
main{max-width:1080px;margin:0 auto;padding:24px 16px 64px;display:grid;gap:16px}
h1{font-size:1.5rem;margin:0}h2{font-size:1rem;margin:0}p{margin:0}
.sub,.note{color:var(--ink2);font-size:.875rem}
.card{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:16px;min-width:0}
.head{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:8px}
.sim{background:var(--warning);color:#191919;font-size:.75rem;font-weight:700;padding:1px 6px;border-radius:4px}
.simbar{background:var(--warning);color:#191919;padding:12px 16px;border-radius:8px;font-weight:600}
.alert{display:flex;gap:12px}
.alert svg,.state svg{flex:none;width:20px;height:20px;margin-top:2px}
.tiles{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.tile{display:flex;flex-direction:column;align-items:flex-start}
.tile .value{font-size:1.75rem;font-weight:600;line-height:1.3}
.empty{color:var(--ink2);font-size:1.125rem}
.charts{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}
.state{display:flex;gap:8px;font-weight:600;margin-bottom:12px}
dl{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:0}
dl div:last-child{grid-column:1/-1}
dt{color:var(--ink2);font-size:.875rem}dd{margin:0;overflow-wrap:anywhere}
.plot{display:grid;grid-template-columns:auto 1fr;column-gap:8px}
.yaxis{display:flex;flex-direction:column;justify-content:space-between;text-align:right;font-size:.75rem;color:var(--ink2);margin:-.75em 0;height:calc(160px + 1.5em)}
.area{position:relative;height:160px;outline-offset:4px;touch-action:pan-y}
.area svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.area line{stroke:var(--line);stroke-width:1;vector-effect:non-scaling-stroke}
.area path{fill:none;stroke:var(--series);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.dot{position:absolute;width:8px;height:8px;margin:-4px;border-radius:50%;background:var(--series);box-shadow:0 0 0 2px var(--surface)}
.xaxis{grid-column:2;display:flex;justify-content:space-between;font-size:.75rem;color:var(--ink2);margin-top:6px}
.cross{position:absolute;top:0;bottom:0;width:1px;background:var(--ink2);pointer-events:none}
.tip{position:absolute;top:0;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font-size:.8125rem;white-space:nowrap;pointer-events:none;z-index:1}
.tip b{display:block}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:.875rem;font-variant-numeric:tabular-nums}
th,td{padding:6px 8px;border-top:1px solid var(--line);text-align:right;white-space:nowrap}
th:first-child,td:first-child{text-align:left;padding-left:0;white-space:normal;overflow-wrap:anywhere;min-width:160px}
th{border-top:0;color:var(--ink2);font-weight:500}
summary{cursor:pointer;color:var(--ink2);font-size:.875rem;margin-top:8px}
`;

const ICON: Record<'good' | 'warning' | 'critical', string> = {
  good: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="var(--good)"/><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2"/></svg>',
  warning:
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l9.5 17H.5z" fill="var(--warning)"/><path d="M10 7v5M10 14v2" stroke="#191919" stroke-width="2"/></svg>',
  critical:
    '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="var(--critical)"/><path d="M10 5v6M10 13v2" stroke="#fff" stroke-width="2"/></svg>',
};

const stateIcon = (state: SitemapState, alert: boolean) => {
  if (state === 'correcto') return ICON.good;
  return state === 'con-errores' || alert ? ICON.critical : ICON.warning;
};

/** Máximo del eje: 1, 2 o 5 por una potencia de 10, y nunca menos de 2 para tener marcas enteras. */
export function niceMax(max: number): number {
  if (max <= 2) return 2;
  const p = 10 ** Math.floor(Math.log10(max));
  return ([1, 2, 4, 10].find((m) => m * p >= max) ?? 10) * p;
}

export function chart(s: Series): string {
  const values = s.points.map((p) => p.value).filter((v) => v !== null);
  if (values.length === 0) return `<p class="empty">${SIN_DATOS}</p>`;
  const top = niceMax(Math.max(...values));
  const x = (i: number) => (i / (s.points.length - 1)) * 100;
  const y = (v: number) => 100 - (v / top) * 100;
  const at = (i: number) => s.points[i]?.value ?? null;
  // Un día sin datos corta la línea: no se dibuja como cero ni se une por encima del hueco.
  let path = '';
  const dots: string[] = [];
  const lastIndex = s.points.findLastIndex((p) => p.value !== null);
  s.points.forEach((p, i) => {
    if (p.value === null) return;
    path += `${at(i - 1) === null ? 'M' : 'L'}${x(i).toFixed(2)} ${y(p.value).toFixed(2)}`;
    const alone = at(i - 1) === null && at(i + 1) === null;
    if (alone || i === lastIndex)
      dots.push(`<i class="dot" style="left:${x(i)}%;top:${y(p.value)}%"></i>`);
  });
  const fmt = (v: number) => new Intl.NumberFormat('es-ES', { useGrouping: 'always' }).format(v);
  const text = (v: number | null) => (v === null ? SIN_DATOS : fmt(v));
  const data = s.points.map((p) => [formatDay(p.date), text(p.value)]);
  const rows = data.map(([d, v]) => `<tr><td>${d}</td><td>${v}</td></tr>`).reverse();
  const first = s.points[0]?.date ?? '';
  const last = s.points.at(-1)?.date ?? '';
  return `<div class="plot"><div class="yaxis"><span>${fmt(top)}</span><span>${fmt(top / 2)}</span><span>0</span></div>
<div class="area" tabindex="0" role="img" aria-label="${esc(s.title)}. Los valores están en la tabla." data-points="${esc(JSON.stringify(data))}">
<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1="0" y2="0"/><line x1="0" x2="100" y1="50" y2="50"/><line x1="0" x2="100" y1="100" y2="100"/><path d="${path}"/></svg>${dots.join('')}</div>
<div class="xaxis"><span>${formatDay(first)}</span><span>${formatDay(last)}</span></div></div>
<details><summary>Ver tabla</summary><div class="scroll"><table><thead><tr><th>Día</th><th>Valor</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></details>`;
}

function tableHtml(t: Table): string {
  if (t.rows.length === 0) {
    return `<p class="empty">${SIN_DATOS}</p><p class="note">${esc(t.empty)}</p>`;
  }
  const cells = (row: string[], tag: string) =>
    row.map((c) => `<${tag}>${esc(c)}</${tag}>`).join('');
  return `<div class="scroll"><table><thead><tr>${cells(t.columns, 'th')}</tr></thead><tbody>${t.rows
    .map((r) => `<tr>${cells(r, 'td')}</tr>`)
    .join('')}</tbody></table></div>`;
}

export function sitemapFacts(s: SitemapStatus): [string, string][] {
  const moment = (iso: string | null) => (iso ? formatMoment(iso) : null);
  return [
    ['Última lectura de Google', moment(s.best.lastDownloaded) ?? SIN_DATOS],
    ['Páginas descubiertas', s.best.discovered === null ? SIN_DATOS : String(s.best.discovered)],
    ['Enviado', moment(s.best.lastSubmitted) ?? SIN_DATOS],
    ['Errores', s.best.errors === null ? SIN_DATOS : String(s.best.errors)],
    [
      'Días con problema',
      s.problemDays === null ? 'ninguno' : `${s.problemDays} (alerta si son más de ${ALERT_DAYS})`,
    ],
    ['Envíos', s.entries.map((e) => e.path).join(' · ')],
  ];
}

function sitemapHtml(v: View): string {
  if (!v.sitemaps?.length) {
    return `<p class="empty">${SIN_DATOS}</p><p class="note">${esc(v.sitemapNote)}</p>`;
  }
  return v.sitemaps
    .map(
      (s) =>
        `<p class="state">${stateIcon(s.state, s.alert)}<span>${esc(STATE_LABEL[s.state])}</span></p><dl>${sitemapFacts(
          s,
        )
          .map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`)
          .join('')}</dl>`,
    )
    .join('');
}

const SCRIPT = `
for (const area of document.querySelectorAll('.area')) {
  const points = JSON.parse(area.dataset.points);
  const cross = document.createElement('div'); cross.className = 'cross'; cross.hidden = true;
  const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true;
  const value = document.createElement('b'); const day = document.createElement('span');
  tip.append(value, day); area.append(cross, tip);
  let index = points.length - 1;
  const show = (i) => {
    index = Math.max(0, Math.min(points.length - 1, i));
    const left = index / (points.length - 1) * 100;
    day.textContent = points[index][0]; value.textContent = points[index][1];
    cross.style.left = left + '%';
    tip.style.left = left > 50 ? 'auto' : 'calc(' + left + '% + 8px)';
    tip.style.right = left > 50 ? 'calc(' + (100 - left) + '% + 8px)' : 'auto';
    cross.hidden = tip.hidden = false;
  };
  const hide = () => { cross.hidden = tip.hidden = true; };
  area.addEventListener('pointermove', (e) => {
    const box = area.getBoundingClientRect();
    show(Math.round((e.clientX - box.left) / box.width * (points.length - 1)));
  });
  area.addEventListener('pointerleave', hide);
  area.addEventListener('focus', () => show(index));
  area.addEventListener('blur', hide);
  area.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); show(index + step); }
  });
}
`;

export function renderHtml(v: View): string {
  const badge = v.simulated ? '<span class="sim">SIMULADO</span>' : '';
  const card = (title: string, extra: string | null, body: string, tag = 'section') =>
    `<${tag} class="card"><div class="head"><h2>${esc(title)}</h2>${badge}${
      extra ? `<span class="note">${esc(extra)}</span>` : ''
    }</div>${body}</${tag}>`;
  const tiles = v.tiles
    .map(
      (t) =>
        `<div class="card tile"><p class="sub">${esc(t.label)}</p><p class="${
          t.value === null ? 'empty' : 'value'
        }">${esc(t.value ?? SIN_DATOS)}</p><p class="note">${esc(t.note)}</p>${badge}</div>`,
    )
    .join('');
  const alerts = v.alerts
    .map(
      (a) =>
        `<div class="card alert" role="alert">${a.level === 'critica' ? ICON.critical : ICON.warning}<div><h2>${esc(
          a.title,
        )} ${badge}</h2><p>${esc(a.detail)}</p></div></div>`,
    )
    .join('');
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${v.simulated ? 'SIMULADO · ' : ''}Dashboard privado</title><style>${CSS}</style></head>
<body><main>
<header><h1>Dashboard privado</h1><p class="sub">${
    v.updatedAt ? `Última recogida: ${formatMoment(v.updatedAt)}` : `Última recogida: ${SIN_DATOS}`
  } · Cifras de los últimos ${WINDOW} días</p></header>
${v.simulated ? '<p class="simbar">SIMULADO: todos los datos de esta página son inventados para probar el diseño.</p>' : ''}
${alerts}
${card('Sitemap en Search Console', null, sitemapHtml(v))}
<div class="tiles">${tiles}</div>
<div class="charts">${v.series.map((s) => card(s.title, null, chart(s))).join('')}</div>
${v.tables.map((t) => card(t.title, t.period, tableHtml(t))).join('\n')}
<p class="note">Un día sin datos se muestra como hueco, no como cero. Google tarda 2-3 días en dar los datos de búsqueda. Cloudflare puede dar cifras estimadas por muestreo.</p>
</main><script>${SCRIPT}</script></body></html>
`;
}
