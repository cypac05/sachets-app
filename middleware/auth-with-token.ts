export default defineNuxtRouteMiddleware(async (to, from) => {
  // Si un token est dans l'URL, on laisse passer
  // Le plugin auto-auth.client.ts gérera l'authentification côté client
  if (to.query.token) {
    return;
  }

  // Côté serveur, on laisse passer (le client vérifiera)
  if (process.server) {
    return;
  }

  // À partir d'ici, on est côté client
  
  // Pour le login classique, vérifier si nuxt-directus a un utilisateur
  const { fetchUser } = useDirectusAuth();
  const directusUser = useDirectusUser();
  
  // Si pas d'utilisateur, essayer de restaurer la session
  if (!directusUser.value) {
    try {
      await fetchUser();
    } catch (error) {
      // Session non valide
    }
  }
  
  // Vérifier à nouveau si on a un utilisateur
  if (directusUser.value) {
    return;
  }
  
  // Pas d'utilisateur nuxt-directus, vérifier le token dans localStorage (pour auth par URL)
  const storedToken = localStorage.getItem('directus_token');
  
  if (storedToken) {
    return;
  }
  
  // Aucune authentification valide, rediriger vers login
  if (typeof window !== 'undefined') {
    window.location.href = '/login';
  }
  return navigateTo('/login');
});
