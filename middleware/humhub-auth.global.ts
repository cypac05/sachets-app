// middleware/humhub-auth.global.ts
// Protège les pages /catalogue et /sachets : redirige vers HumHub si non connecté.

import { setCookie } from 'h3';
export default defineNuxtRouteMiddleware(async (to) => {
  const routesProtegees = ['/catalogue', '/sachets', '/print'];

  if (!routesProtegees.some((r) => to.path.startsWith(r))) {
    return; // page publique, on ne fait rien
  }

  try {
    const headers = useRequestHeaders(['cookie']);
    const { authenticated } = await $fetch('/api/auth/check', { headers });
    if (authenticated) return;
  } catch {
    // en cas d'erreur de vérification, on bloque par sécurité
  }

  // Non connecté : mémoriser la destination dans un cookie partagé,
  // puis passer par la page relais HumHub (URL interne, redirect suivi).
  const humhubUrl = 'https://www.seedroutes.org';
  const retour = 'https://roots.seedroutes.org' + to.fullPath;
  const pageRelais = 'https://www.seedroutes.org/p/112';
  const event = useRequestEvent();
  if (event) {
    setCookie(event, 'catalogue_redirect', retour, {
      domain: '.seedroutes.org',
      path: '/',
      maxAge: 300,
      sameSite: 'lax',
      secure: true,
    });
  }

  return navigateTo(`${humhubUrl}/user/auth/login?redirect=${encodeURIComponent(pageRelais)}`, { external: true });
});