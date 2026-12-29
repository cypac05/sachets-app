export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const slug = getRouterParam(event, 'slug');
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Identifiant manquant.' });
  deleteStoredCatalogue(slug);
  return { deleted: true };
});
