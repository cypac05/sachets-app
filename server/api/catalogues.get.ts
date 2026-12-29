import { catalogues } from '../../config/catalogues';

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store');
  await requireHumhubAuth(event);
  return [...Object.values(catalogues), ...listStoredCatalogues()];
});
