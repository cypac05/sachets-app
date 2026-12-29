export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store');
  return { admin: await isHumhubAdmin(event) };
});
