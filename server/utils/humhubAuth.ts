// Vérification de la session HumHub à partir des cookies posés sur .seedroutes.org

import { createHash } from 'node:crypto';
import type { H3Event } from 'h3';

// Une page de catalogue charge de nombreuses photos : on évite d'interroger HumHub pour chacune.
const CACHE_MS = 60_000;
const cache = new Map<string, { expires: number; result: Promise<boolean> }>();

async function askHumhub(cookieHeader: string): Promise<boolean> {
  const humhubUrl = process.env.HUMHUB_URL || 'https://www.seedroutes.org';
  try {
    const response = await $fetch.raw(`${humhubUrl}/p/112`, {
      headers: { Cookie: cookieHeader },
      redirect: 'manual',
      ignoreResponseError: true,
    });
    return response.status === 200;
  } catch {
    // erreur réseau : non authentifié
    return false;
  }
}

export async function isHumhubAuthenticated(event: H3Event): Promise<boolean> {
  const cookies = parseCookies(event);
  if (!cookies['PHPSESSID'] && !cookies['_identity']) return false;

  const cookieHeader = Object.entries(cookies)
    .filter(([name]) => ['PHPSESSID', '_identity'].includes(name))
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');

  const key = createHash('sha256').update(cookieHeader).digest('hex');
  const now = Date.now();
  for (const [k, entry] of cache) {
    if (entry.expires <= now) cache.delete(k);
  }

  let entry = cache.get(key);
  if (!entry) {
    entry = { expires: now + CACHE_MS, result: askHumhub(cookieHeader) };
    cache.set(key, entry);
  }

  const authenticated = await entry.result;
  // Les refus ne sont pas conservés : une nouvelle connexion est prise en compte immédiatement.
  if (!authenticated) cache.delete(key);
  return authenticated;
}

export async function requireHumhubAuth(event: H3Event): Promise<void> {
  if (!(await isHumhubAuthenticated(event))) {
    throw createError({ statusCode: 401, statusMessage: 'Connexion au reseau requise' });
  }
}
