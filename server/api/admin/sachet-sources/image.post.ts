export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const body = await readBody(event);
  const { api, token, id } = parseSachetConnection(body);
  if (typeof body.file !== 'string' || !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,199}$/.test(body.file)) {
    throw createError({ statusCode: 400, statusMessage: 'Image invalide.' });
  }
  const response = await requestDirectus(new URL(`${api}/assets/${encodeURIComponent(body.file)}`), sachetToken(id, api, token));
  if (!/^image\/(?:jpeg|png|gif|webp|avif)(?:;|$)/i.test(response.contentType)) {
    throw createError({ statusCode: 415, statusMessage: 'Format d’image non pris en charge.' });
  }
  setHeader(event, 'content-type', response.contentType);
  setHeader(event, 'x-content-type-options', 'nosniff');
  return response.body;
});
