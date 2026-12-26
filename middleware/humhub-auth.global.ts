// middleware/humhub-auth.global.ts
// Protège les pages /catalogue et /sachets : redirige vers HumHub si non connecté.

export default defineNuxtRouteMiddleware(async (to) => {
  const routesProtegees = ['/catalogue', '/sachets', '/print'];

  if (!routesProtegees.some((r) => to.path.startsWith(r))) {
    return; // page publique, on ne fait rien
  }

  try {
    const { authenticated } = await $fetch('/api/auth/check');
    if (authenticated) return;
  } catch {
    // en cas d'erreur de vérification, on bloque par sécurité
  }

  // Non connecté : redirection vers la connexion HumHub, avec retour ensuite
  const humhubUrl = 'https://www.seedroutes.org';
  const retour = encodeURIComponent('https://roots.seedroutes.org' + to.fullPath);
  return navigateTo(`${humhubUrl}/user/auth/login?redirect=${retour}`, { external: true });
});