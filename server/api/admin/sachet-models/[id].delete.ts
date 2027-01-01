export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  deleteSachetModel(getRouterParam(event, 'id') || '');
  return { deleted: true };
});
