# Job Application Tracker

React interface for the CS 499 job-search tracker. The API and database live in `../server`. Setup, the live site, and the API overview are in the repository root `README.md`.

## Live prototype

https://jorbackend.github.io/Fall2026-CS499-Project/

## Setup and run

From the repository root:

```bash
npm install
npm run dev
```

Open http://localhost:5173/Fall2026-CS499-Project/

The `/Fall2026-CS499-Project/` path is required because Vite `base` is set to the GitHub repository name. The dev server proxies `/api` to http://localhost:3001.

From this folder:

```bash
npm run build
npm run preview
npm run deploy
```

`npm run deploy` builds the app and publishes the `dist` folder to the `gh-pages` branch. The build also copies `index.html` to `404.html` so client-side routes load on GitHub Pages.

The hosted site calls https://job-tracker-api-1h09.onrender.com from `VITE_API_URL`. That API stores records in the free Render Postgres database. Locally, the dev server proxies `/api` to the API on port 3001.
