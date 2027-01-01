export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  deleteSachetSource(getRouterParam(event, 'id') || '');
  return { deleted: true };
});
