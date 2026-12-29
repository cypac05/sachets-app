// Vérification de la session HumHub à partir des cookies posés sur .seedroutes.org

import { createHash } from 'node:crypto';
import { createError, parseCookies, type H3Event } from 'h3';

// Une page de catalogue charge de nombreuses photos : on évite d'interroger HumHub pour chacune.
const CACHE_MS = 60_000;
const cache = new Map<string, { expires: number; result: Promise<boolean> }>();
async function askHumhub(cookieHeader: string, pagePath: string, marker: string): Promise<boolean> {
  const humhubUrl = process.env.HUMHUB_URL || 'https://www.seedroutes.org';
  if (!/^\/p\/[0-9]+$/.test(pagePath)) {
    console.error('Le chemin de la page HumHub doit avoir le format /p/<numéro>.');
    return false;
  }

  try {
    const url = new URL(pagePath, humhubUrl);
    const options = {
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    } as const;
    const [visitor, member] = await Promise.all([
      fetch(url, options),
      fetch(url, { ...options, headers: { Cookie: cookieHeader } }),
    ]);

    // La page doit exister pour le membre et ne pas montrer le repère au visiteur.
    if (member.status !== 200 || ![200, 401, 403, 301, 302, 303, 307, 308].includes(visitor.status)) {
      return false;
    }
    const [visitorBody, memberBody] = await Promise.all([visitor.text(), member.text()]);
    return memberBody.includes(marker) && !visitorBody.includes(marker);
  } catch (error) {
    console.error('Vérification HumHub impossible :', error);
    return false;
  }
}

function humhubCookies(event: H3Event): string | null {
  const cookies = parseCookies(event);
  if (!cookies['PHPSESSID'] && !cookies['_identity']) return null;

  return Object.entries(cookies)
    .filter(([name]) => ['PHPSESSID', '_identity'].includes(name))
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
}

export async function isHumhubAuthenticated(event: H3Event): Promise<boolean> {
  const cookieHeader = humhubCookies(event);
  if (!cookieHeader) return false;

  const key = createHash('sha256').update(cookieHeader).digest('hex');
  const now = Date.now();
  for (const [k, entry] of cache) {
    if (entry.expires <= now) cache.delete(k);
  }

  let entry = cache.get(key);
  if (!entry) {
    entry = {
      expires: now + CACHE_MS,
      result: askHumhub(cookieHeader, process.env.HUMHUB_AUTH_PAGE_PATH || '/p/117', 'ACCES-MEMBRE-OK'),
    };
    cache.set(key, entry);
  }

  const authenticated = await entry.result;
  // Les refus ne sont pas conservés : une nouvelle connexion est prise en compte immédiatement.
  if (!authenticated) cache.delete(key);
  return authenticated;
}

export async function isHumhubAdmin(event: H3Event): Promise<boolean> {
  const cookieHeader = humhubCookies(event);
  if (!cookieHeader || !(await isHumhubAuthenticated(event))) return false;
  return askHumhub(cookieHeader, process.env.HUMHUB_ADMIN_PAGE_PATH || '/p/118', 'ACCES-ADMIN-OK');
}

export async function requireHumhubAdmin(event: H3Event): Promise<void> {
  if (!(await isHumhubAdmin(event))) {
    throw createError({ statusCode: 403, statusMessage: 'Acces administrateur requis' });
  }
}

export async function requireHumhubAuth(event: H3Event): Promise<void> {
  if (!(await isHumhubAuthenticated(event))) {
    throw createError({ statusCode: 401, statusMessage: 'Connexion au reseau requise' });
  }
}
