export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  return updateSachetModel(getRouterParam(event, 'id') || '', parseSachetModel(await readBody(event)));
});
