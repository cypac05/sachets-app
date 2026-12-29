export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const { config, token } = parseCatalogue(await readBody(event));
  if (config.slug !== getRouterParam(event, 'slug')) throw createError({ statusCode: 400, statusMessage: 'Identifiant modifié.' });
  updateStoredCatalogue(config, token);
  return config;
});
