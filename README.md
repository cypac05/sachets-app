# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Vérification de la connexion HumHub

L'application vérifie la session en ouvrant une page HumHub réservée à tous les membres connectés. Par défaut, cette page est `/p/117` sur `HUMHUB_URL` (par défaut `https://www.seedroutes.org`). Pour changer de page sans modifier le code, définir `HUMHUB_AUTH_PAGE_PATH=/p/123` dans l'environnement du serveur, puis redémarrer l'application.

La page doit contenir exactement `ACCES-MEMBRE-OK` dans son HTML rendu côté serveur. Ce texte est un repère, **pas un secret**. L'application contrôle qu'il est présent avec les cookies du membre et absent sans cookies. Si la page est supprimée, publique, inaccessible ou ne contient plus le repère, l'accès est refusé. Une vérification réussie reste en cache au maximum une minute.

Après tout changement de page ou de permissions, vérifier à la fois l'accès d'un membre et le refus d'un visiteur anonyme, y compris les routes `/api/catalogue/...` et `/api/assets/...`. Cette vérification ne distingue pas les espaces ni les rôles. La page relais utilisée après connexion est distincte et reste configurée séparément dans le middleware.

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
