export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const { api, collection, token, id } = parseSachetConnection(await readBody(event));
  const secret = sachetToken(id, api, token);
  const read = async (sort: string) => {
    const url = new URL(`${api}/items/${encodeURIComponent(collection)}`);
    url.searchParams.set('fields', '*.*.*');
    url.searchParams.set('limit', '100');
    if (sort) url.searchParams.set('sort', sort);
    return requestDirectus(url, secret);
  };
  // Les lots récents d'abord ; certaines tables n'ont pas de champ « id » triable.
  const response = await read('-id').catch(() => read(''));
  let payload: { data?: unknown } | undefined;
  try { payload = JSON.parse(response.body.toString('utf8')); } catch { /* signalé ci-dessous */ }
  if (!payload || !Array.isArray(payload.data)) {
    throw createError({ statusCode: 502, statusMessage: 'Réponse Directus invalide.' });
  }
  return payload.data as Record<string, unknown>[];
});
