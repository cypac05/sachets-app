export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const body = await readBody(event);
  if (!body || typeof body !== 'object' || typeof body.api !== 'string' || typeof body.id !== 'string' ||
      typeof body.token !== 'string' || body.token.length > 4096 || /[\u0000-\u001f\u007f]/.test(body.token) ||
      !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,199}$/.test(body.id)) {
    throw createError({ statusCode: 400, statusMessage: 'Photo invalide.' });
  }
  const base = directusBase(body.api);
  const response = await requestDirectus(new URL(`${base}/assets/${encodeURIComponent(body.id)}`), body.token);
  if (!/^image\/(?:jpeg|png|gif|webp|avif)(?:;|$)/i.test(response.contentType)) {
    throw createError({ statusCode: 415, statusMessage: 'Format d’image non pris en charge.' });
  }
  setHeader(event, 'content-type', response.contentType);
  setHeader(event, 'x-content-type-options', 'nosniff');
  return response.body;
});
