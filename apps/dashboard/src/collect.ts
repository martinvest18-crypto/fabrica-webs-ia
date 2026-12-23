/** Recogida diaria: cada fuente va por separado, para que un fallo no tire las demás. */
import { fetchVisits } from './cloudflare.ts';
import { addDays, isoDay } from './dates.ts';
import { accessToken, fetchSearch, fetchSitemaps, type Http } from './google.ts';
import type { Block, Snapshot } from './types.ts';

export interface Credentials {
  gscServiceAccount?: string | undefined;
  cloudflareToken?: string | undefined;
  cloudflareAccountId?: string | undefined;
}

async function attempt<T>(run: () => Promise<T>): Promise<Block<T>> {
  try {
    return { status: 'ok', data: await run() };
  } catch (e) {
    return { status: 'error', reason: e instanceof Error ? e.message : String(e) };
  }
}

export async function collect(
  siteUrl: string,
  cred: Credentials,
  now: Date,
  http: Http = fetch,
): Promise<Snapshot> {
  const today = isoDay(now);
  const yesterday = addDays(today, -1);
  const property = new URL('/', siteUrl).href; // propiedad de tipo "Prefijo de la URL"
  const missing = (names: string): Block<never> => ({
    status: 'sin-conectar',
    reason: `Falta configurar ${names} en GitHub Secrets.`,
  });

  let sitemaps: Snapshot['sitemaps'] = missing('GSC_SERVICE_ACCOUNT');
  let search: Snapshot['search'] = missing('GSC_SERVICE_ACCOUNT');
  const { gscServiceAccount, cloudflareToken, cloudflareAccountId } = cred;
  if (gscServiceAccount) {
    const token = await attempt(() => accessToken(gscServiceAccount, now, http));
    if (token.status === 'ok') {
      const range = { startDate: addDays(today, -28), endDate: yesterday };
      [sitemaps, search] = await Promise.all([
        attempt(() => fetchSitemaps(token.data, property, http)),
        attempt(() => fetchSearch(token.data, property, range, http)),
      ]);
    } else {
      sitemaps = token;
      search = token;
    }
  }

  // 7 días: Cloudflare solo guarda sin muestrear la última semana. El histórico lo acumulamos aquí.
  const visits: Snapshot['visits'] =
    cloudflareToken && cloudflareAccountId
      ? await attempt(() =>
          fetchVisits(
            cloudflareToken,
            cloudflareAccountId,
            new URL(siteUrl).host,
            { startDate: addDays(today, -7), endDate: yesterday },
            http,
          ),
        )
      : missing('CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID');

  return {
    date: today,
    collectedAt: now.toISOString(),
    simulated: false,
    sitemaps,
    search,
    visits,
  };
}
