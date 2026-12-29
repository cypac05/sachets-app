# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Vérification de la connexion HumHub

Toutes les pages de l'application, y compris l'accueil et la connexion Directus, exigent une session HumHub. Les routes API et les fichiers statiques sont distincts du middleware des pages ; les API de données doivent vérifier la session côté serveur.

L'application vérifie la session en ouvrant une page HumHub réservée à tous les membres connectés. Par défaut, cette page est `/p/117` sur `HUMHUB_URL` (par défaut `https://www.seedroutes.org`). Pour changer de page sans modifier le code, définir `HUMHUB_AUTH_PAGE_PATH=/p/123` dans l'environnement du serveur, puis redémarrer l'application.

La page doit contenir exactement `ACCES-MEMBRE-OK` dans son HTML rendu côté serveur. Ce texte est un repère, **pas un secret**. L'application contrôle qu'il est présent avec les cookies du membre et absent sans cookies. Si la page est supprimée, publique, inaccessible ou ne contient plus le repère, l'accès est refusé. Une vérification réussie reste en cache au maximum une minute.

Après tout changement de page ou de permissions, vérifier à la fois l'accès d'un membre et le refus d'un visiteur anonyme, y compris les routes `/api/catalogue/...` et `/api/assets/...`. Cette vérification ne distingue pas les espaces ni les rôles. La page relais utilisée après connexion est distincte et reste configurée séparément dans le middleware.

### Responsables des catalogues

La page `/p/118` est réservée au groupe des responsables et contient le texte `ACCES-ADMIN-OK` dans son HTML rendu côté serveur. Pour utiliser une autre page, définir `HUMHUB_ADMIN_PAGE_PATH=/p/123` dans l'environnement du serveur, puis redémarrer. Ce repère n'est pas un secret. L'accès exige également une session membre valide et n'est pas limité à un espace.

La réponse de `/api/auth/admin` indique si la session est reconnue comme responsable. Les futures routes d'administration doivent aussi appeler `requireHumhubAdmin` côté serveur : masquer un bouton ne protège pas les données. Les droits administrateur ne sont pas mis en cache par l'application.

La vérification compare les réponses avec et sans cookies, mais **ne peut pas détecter une page accessible à tous les membres**. Vérifier avec un compte membre ordinaire, un responsable et un visiteur anonyme que seul le responsable voit le repère et reçoit `{"admin":true}` ; répéter ces vérifications après chaque modification de permissions HumHub. Une page publique, supprimée, sans repère ou inaccessible est refusée.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
