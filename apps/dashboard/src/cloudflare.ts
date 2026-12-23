/**
 * Cloudflare Web Analytics por la API GraphQL.
 * Confirmado en la documentación oficial: dirección, cabecera, permiso "Account Analytics: Read" y
 * nombre del conjunto de datos. SIN CONFIRMAR hasta la primera conexión real: los campos de filtro y
 * dimensiones, que la documentación no lista. Si alguno no existe, la API responde con un error y el
 * dashboard lo muestra; nunca se convierte en ceros.
 */
import type { Http } from './google.ts';
import type { VisitsData } from './types.ts';

const API = 'https://api.cloudflare.com/client/v4/graphql';

interface Group {
  count: number;
  sum: { visits: number };
  dimensions: { date?: string; requestPath?: string };
}

interface Reply {
  data?: { viewer?: { accounts?: { days: Group[]; pages: Group[] }[] } } | null;
  errors?: { message: string }[] | null;
}

export function buildQuery(
  accountId: string,
  host: string,
  range: { startDate: string; endDate: string },
): string {
  // Los valores van dentro de la consulta, así que solo se admiten con el formato exacto esperado.
  if (!/^[a-f0-9]{32}$/.test(accountId)) {
    throw new Error(
      'CLOUDFLARE_ACCOUNT_ID no es válido: son 32 caracteres (números y letras a-f).',
    );
  }
  if (!/^[a-z0-9.-]+$/.test(host)) throw new Error(`Dominio no válido: ${host}`);
  const filter = `{datetime_geq: "${range.startDate}T00:00:00Z", datetime_leq: "${range.endDate}T23:59:59Z", requestHost: "${host}", bot: 0}`;
  const node = (alias: string, limit: number, order: string, dimension: string) =>
    `${alias}: rumPageloadEventsAdaptiveGroups(limit: ${limit}, filter: ${filter}, orderBy: [${order}]) { count sum { visits } dimensions { ${dimension} } }`;
  return `{ viewer { accounts(filter: {accountTag: "${accountId}"}) { ${node('days', 100, 'date_ASC', 'date')} ${node('pages', 50, 'count_DESC', 'requestPath')} } } }`;
}

export async function fetchVisits(
  token: string,
  accountId: string,
  host: string,
  range: { startDate: string; endDate: string },
  http: Http,
): Promise<VisitsData> {
  const res = await http(API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: buildQuery(accountId, host, range), variables: {} }),
  });
  const reply = (await res.json().catch(() => ({}))) as Reply;
  if (!res.ok || reply.errors?.length) {
    const msg = reply.errors?.map((e) => e.message).join('; ');
    const hint =
      res.status === 401 || res.status === 403 || /auth/i.test(msg ?? '')
        ? ' Revisa que el token tenga el permiso "Account Analytics: Read".'
        : '';
    throw new Error(`Cloudflare respondió HTTP ${res.status}${msg ? ` (${msg})` : ''}.${hint}`);
  }
  const account = reply.data?.viewer?.accounts?.[0];
  if (!account) throw new Error('Cloudflare no devolvió datos de esa cuenta: revisa el ID.');
  return {
    ...range,
    days: account.days.flatMap((g) =>
      g.dimensions.date
        ? { date: g.dimensions.date, visits: g.sum.visits, pageviews: g.count }
        : [],
    ),
    pages: account.pages.flatMap((g) =>
      g.dimensions.requestPath
        ? { path: g.dimensions.requestPath, visits: g.sum.visits, pageviews: g.count }
        : [],
    ),
  };
}
