import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Huellas de redes publicitarias conocidas. */
export const AD_PATTERNS = [
  /googlesyndication/i,
  /adsbygoogle/i,
  /doubleclick\.net/i,
  /googletagservices/i,
  /adservice\.google/i,
  /amazon-adsystem/i,
  /taboola/i,
  /outbrain/i,
  /ezoic/i,
  /propellerads/i,
  /media\.net/i,
  /data-ad-client/i,
];

/** Cualquier <script src="http…"> externo (en F1 no se permite ninguno). */
const EXTERNAL_SCRIPT = /<script[^>]+src=["']?(?:https?:)?\/\//i;

export function scanText(text: string): string[] {
  const hits = AD_PATTERNS.filter((re) => re.test(text)).map((re) => re.source);
  if (EXTERNAL_SCRIPT.test(text)) hits.push('script externo');
  return hits;
}

export function scanDir(dir: string): { file: string; hits: string[] }[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(html|js|mjs|css)$/.test(f))
    .map((f) => ({ file: f, hits: scanText(readFileSync(join(dir, f), 'utf8')) }))
    .filter((r) => r.hits.length > 0);
}
