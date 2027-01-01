export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const { source, token } = parseSachetSource(await readBody(event));
  const created = createSachetSource(source, token);
  setResponseStatus(event, 201);
  return created;
});
