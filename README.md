# TradeCoin Web (FN)

React SPA frontend for TradeCoin, deployed to **GitHub Pages**. Talks to the FastAPI
backend (`cointrade_BN`) over HTTPS. Migrated from the original Next.js app to a
client-only single-page app.

## Stack
Vite · React 19 · TypeScript · React Router (HashRouter) · TanStack Query · Tailwind CSS v4

## Local development

```bash
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:8000 (the local backend)
npm run dev               # http://localhost:5173
```

The backend (`cointrade_BN`) must be running locally at `VITE_API_URL` (default
`http://localhost:8000`). Auth uses a JWT kept in `localStorage` and sent as a
`Bearer` token; routing uses `HashRouter` (URLs look like `/#/dashboard`) so deep
links work on GitHub Pages without server rewrites.

## Build

```bash
npm run build            # outputs to dist/  (base path: /cointrade_FN/)
npm run preview
```

## Deployment (GitHub Pages)

`.github/workflows/deploy.yml` builds on every push to `main` and deploys `dist/` to
Pages. Two one-time setup steps:

1. **Settings → Pages → Source: GitHub Actions.**
2. **Settings → Secrets and variables → Actions → Variables →** add
   `VITE_API_URL = https://<your-railway-app>.up.railway.app` (the deployed backend).
   Must be HTTPS — Pages is served over HTTPS and will block an HTTP backend
   (mixed content). Also add this origin (`https://hwangseungbo.github.io`) to the
   backend's `CORS_ORIGINS`.

Live URL: `https://hwangseungbo.github.io/cointrade_FN/`
