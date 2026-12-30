export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const body = await readBody(event);
  if (!body || typeof body !== 'object' || typeof body.api !== 'string' || typeof body.collection !== 'string' ||
      typeof body.path !== 'string' || typeof body.token !== 'string' || body.token.length > 4096 ||
      /[\u0000-\u001f\u007f]/.test(body.token) || !/^[a-zA-Z0-9_-]{1,200}$/.test(body.collection) ||
      [body.path, body.firstNamePath || body.path].some(path => typeof path !== 'string' || path.length > 200 ||
        !/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(path))) {
    throw createError({ statusCode: 400, statusMessage: 'Source invalide.' });
  }
  const base = directusBase(body.api);
  let token: string = body.token;
  if (!token && typeof body.slug === 'string') {
    const stored = readStoredCatalogue(body.slug);
    // The saved token must never be sent to another Directus instance.
    if (stored && stored.api === base) token = stored.token;
  }
  const url = new URL(`${base}/items/${encodeURIComponent(body.collection)}`);
  url.searchParams.set('fields', [body.path, body.firstNamePath].filter(Boolean).join(','));
  url.searchParams.set('limit', '-1');
  const response = await requestDirectus(url, token);
  let payload: unknown;
  try { payload = JSON.parse(response.body.toString('utf8')); } catch {
    throw createError({ statusCode: 502, statusMessage: 'Réponse Directus invalide.' });
  }
  if (!payload || typeof payload !== 'object' || !('data' in payload) || !Array.isArray(payload.data)) {
    throw createError({ statusCode: 502, statusMessage: 'Réponse Directus invalide.' });
  }
  const names = new Set(payload.data.map(row => producerName(row, body.path, body.firstNamePath)).filter(Boolean));
  return [...names].sort((a, b) => a.localeCompare(b, 'fr'));
});
