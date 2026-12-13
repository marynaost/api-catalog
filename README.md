# Rick and Morty Catalog

A catalog of characters from the Rick and Morty series. The data comes from the public [Rick and Morty API](https://rickandmortyapi.com/documentation).

**Live demo:** https://marynaost.github.io/api-catalog/

## Features

- Character cards with an image and a name
- Search by name
- Page-by-page navigation
- Dialog with character details: status, species, gender, origin, location and episodes
- Light and dark themes: the app follows the system theme at first, then remembers your choice
- Loading indicator, "nothing found" message, and an error message with a retry button

## Tech stack

- React 19 and TypeScript
- Vite
- Tailwind CSS 4
- Vitest and Testing Library
- ESLint

## Getting started

You need Node.js 22.22.2+, 24.15+ or 26+.

```bash
git clone https://github.com/marynaost/api-catalog.git
cd api-catalog
npm ci
npm run dev
```

Open http://localhost:5173/api-catalog/. If the port is busy, use the address from the terminal.

The API does not need a key, so there are no environment variables to set.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Checks the types and builds the app into `dist` |
| `npm run preview` | Serves the production build locally |
| `npm test` | Runs the tests once |
| `npm run lint` | Runs ESLint |

## Deployment

GitHub Actions builds the app and deploys it to GitHub Pages after each push to `main`.

## Development notes

[NOTES.md](NOTES.md) contains the prompts, plans, code reviews and browser checks for each feature (in Ukrainian).
