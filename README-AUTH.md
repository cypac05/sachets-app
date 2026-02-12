# Script pour générer un lien d'accès direct à l'app sachets
# À utiliser depuis Directus pour créer des liens automatiques

## UTILISATION

### Dans Directus, créer un bouton/lien personnalisé :

1. **Créer un flow Directus** (optionnel, pour automatiser) :
   - Trigger : Manuel
   - Action : Générer l'URL avec le token de l'utilisateur actuel

2. **Ou créer un lien simple dans une page HTML custom** :
   ```html
   <a href="https://votre-app-sachets.com/sachets?token={{$directus.user.token}}" 
      target="_blank" 
      class="button">
      📦 Ouvrir l'application de mise en sachet
   </a>
   ```

3. **Ou utiliser l'API Directus pour générer le token** :
   ```javascript
   // Dans un module custom Directus
   const token = await directus.auth.token;
   const appUrl = `https://votre-app-sachets.com/sachets?token=${token}`;
   ```

## FORMAT DU LIEN

```
https://votre-app-sachets.com/sachets?token=VOTRE_TOKEN_DIRECTUS
```

## CE QUI SE PASSE

1. L'utilisateur clique sur le lien depuis Directus
2. L'app sachets reçoit le token dans l'URL
3. Le plugin auto-auth.ts récupère automatiquement le token
4. L'utilisateur est connecté SANS avoir à retaper ses identifiants
5. Le token est stocké en localStorage pour les visites suivantes
6. L'URL est nettoyée (le token est retiré pour la sécurité)

## SÉCURITÉ

- ✅ Le token est transmis via HTTPS (chiffré)
- ✅ Le token est retiré de l'URL après utilisation
- ✅ Le token est stocké localement (localStorage)
- ⚠️ Ne partagez jamais un lien avec token par email/SMS non chiffré
- ✅ Les tokens Directus expirent automatiquement selon votre configuration

## EXEMPLE DANS DIRECTUS

Pour ajouter un lien dans l'interface Directus, vous pouvez :

1. **Créer une page HTML dans Directus** avec ce code :
   ```html
   <!DOCTYPE html>
   <html>
   <body>
     <script>
       // Récupérer le token de la session Directus
       const directusToken = localStorage.getItem('directus_token');
       const appUrl = `https://sachets.votredomaine.com/sachets?token=${directusToken}`;
       
       // Ouvrir l'app
       window.open(appUrl, '_blank');
     </script>
   </body>
   </html>
   ```

2. **Ou ajouter un module dans la navigation Directus** (extensions)

## ALTERNATIVE : SESSION PARTAGÉE

Si vous hébergez l'app sachets sur le même domaine que Directus :
- Directus : `gdm.farmingsoul.org`
- App : `gdm.farmingsoul.org/sachets`

Alors le token sera automatiquement partagé via les cookies et aucun ?token= ne sera nécessaire !
