export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const { config, token } = parseCatalogue(await readBody(event));
  createStoredCatalogue(config, token || '');
  setResponseStatus(event, 201);
  return config;
});
