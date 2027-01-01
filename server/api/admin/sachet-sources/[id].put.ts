export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const { source, token } = parseSachetSource(await readBody(event));
  return updateSachetSource(getRouterParam(event, 'id') || '', source, token);
});
