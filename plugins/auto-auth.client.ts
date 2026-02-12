export default defineNuxtPlugin({
  name: 'auto-auth',
  enforce: 'pre',
  async setup(nuxtApp) {
    if (!process.client) {
      return;
    }

    const route = useRoute();

    // Vérifier si un token est dans l'URL
    const tokenFromUrl = route.query.token as string;
    
    if (tokenFromUrl) {
      try {
        // Sauvegarder dans localStorage
        localStorage.setItem('directus_token', tokenFromUrl);
        
        // Nettoyer l'URL (retirer le token pour la sécurité)
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      } catch (error) {
        localStorage.removeItem('directus_token');
      }
    }
  }
});
