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
        
        // Nettoyer l'URL après un court délai pour que le middleware puisse voir le token
        setTimeout(() => {
          const cleanUrl = window.location.pathname;
          window.history.replaceState({}, '', cleanUrl);
        }, 100);
      } catch (error) {
        localStorage.removeItem('directus_token');
      }
    }
  }
});
