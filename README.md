# vue-admin-panel

Opsdesk, an admin panel for [laravel-saas-api](https://github.com/bbubertech/laravel-saas-api):
customers, users and roles, the audit log, bulk imports and plan usage for one company.

Work in progress. The roadmap below tracks what is done.

## Stack

- Vue 3 with `<script setup>` and TypeScript (strict)
- Vue Router, Tailwind CSS 4, motion-v for the few transitions it has
- Vitest and Vue Test Utils, ESLint and Prettier on GitHub Actions

## Design

The panel is a work tool for operations staff, so it aims to read like a tidy ledger:
one typeface (IBM Plex Sans), a cool neutral background, pine green for actions and amber
only for focus and markers. The one drawn element is the usage ruler that shows plan
limits. Reasons and tokens are in [docs/design.md](docs/design.md); `/styleguide` shows
them in the browser.

## Running locally

```bash
npm install
npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Type check and production build |
| `npm test` | Unit and component tests |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

## Roadmap

- [x] Project setup, design tokens, CI
- [ ] API client and authentication
- [ ] App shell and dashboard
- [ ] Data tables with filters
- [ ] Forms, users and plan page
- [ ] Bulk import and export
