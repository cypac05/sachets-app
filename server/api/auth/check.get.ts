// server/api/auth/check.get.ts
// Vérifie la session HumHub : le navigateur envoie ses cookies (PHPSESSID + _identity,
// posés sur .seedroutes.org), le serveur Nuxt les transmet à HumHub pour validation.

export default defineEventHandler(async (event) => {
  const humhubUrl = process.env.HUMHUB_URL || 'https://www.seedroutes.org';

  const cookies = parseCookies(event);
  const sessionId = cookies['PHPSESSID'];
  const identity = cookies['_identity'];

  if (!sessionId && !identity) {
    return { authenticated: false };
  }

  const cookieHeader = Object.entries(cookies)
    .filter(([name]) => ['PHPSESSID', '_identity'].includes(name))
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');

  try {
    const response = await $fetch.raw(`${humhubUrl}/mail/mail/index`, {
      headers: { Cookie: cookieHeader },
      redirect: 'manual',
      ignoreResponseError: true,
    });

    if (response.status === 200) {
      return { authenticated: true };
    }
  } catch {
    // erreur réseau : non authentifié
  }

  return { authenticated: false };
});