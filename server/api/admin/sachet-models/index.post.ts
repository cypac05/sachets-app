export default defineEventHandler(async (event) => {
  await requireCatalogueAdmin(event, true);
  const model = createSachetModel(parseSachetModel(await readBody(event)));
  setResponseStatus(event, 201);
  return model;
});
