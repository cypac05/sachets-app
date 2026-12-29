export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event);
  return listStoredCatalogues();
});
