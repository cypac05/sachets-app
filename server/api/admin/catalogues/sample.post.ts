export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const body = await readBody(event);
  if (!body || typeof body !== 'object' || typeof body.api !== 'string' || typeof body.collection !== 'string' ||
      typeof body.token !== 'string' || body.token.length > 4096 || /[\u0000-\u001f\u007f]/.test(body.token) ||
      !/^[a-zA-Z0-9_-]{1,200}$/.test(body.collection)) {
    throw createError({ statusCode: 400, statusMessage: 'Source invalide.' });
  }
  const base = directusBase(body.api);
  const url = new URL(`${base}/items/${encodeURIComponent(body.collection)}`);
  url.searchParams.set('fields', '*.*.*');
  url.searchParams.set('limit', '25');
  const response = await requestDirectus(url, body.token);
  let payload: unknown;
  try { payload = JSON.parse(response.body.toString('utf8')); } catch {
    throw createError({ statusCode: 502, statusMessage: 'Réponse Directus invalide.' });
  }
  if (!payload || typeof payload !== 'object' || !('data' in payload) || !Array.isArray(payload.data)) {
    throw createError({ statusCode: 502, statusMessage: 'Réponse Directus invalide.' });
  }
  return payload.data;
});
