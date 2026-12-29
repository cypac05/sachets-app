// server/api/auth/check.get.ts
// Indique aux pages si la session HumHub du navigateur est valide.

export default defineEventHandler(async (event) => {
  return { authenticated: await isHumhubAuthenticated(event) };
});
