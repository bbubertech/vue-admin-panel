# vue-admin-panel

Opsdesk, an admin panel for [laravel-saas-api](https://github.com/bbubertech/laravel-saas-api):
customers, users and roles, the audit log, bulk imports and plan usage for one company.

**[Open the live demo](https://bbubertech.github.io/vue-admin-panel/)** and choose _Use demo
account_. It runs in the browser against a mock of the API, with made-up data.

![Overview with plan usage and recent activity](docs/screenshots/overview.png)

## Stack

- Vue 3 with `<script setup>` and TypeScript (strict)
- Vue Router, Tailwind CSS 4, motion-v for the few transitions it has
- Vitest and Vue Test Utils, ESLint and Prettier on GitHub Actions

## Design

The panel is a work tool for operations staff, so it aims to read like a tidy ledger:
IBM Plex Sans for text and its condensed cut for headings and figures, a cool neutral
background, pine green for actions and amber
only for focus and markers. The one drawn element is the usage ruler that shows plan
limits. Reasons and tokens are in [docs/design.md](docs/design.md); `/styleguide` shows
them in the browser.

## Screens

|                                                                             |                                                                 |
| --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Editing a customer in the side panel](docs/screenshots/customer-edit.png) | ![CSV import with per-line errors](docs/screenshots/import.png) |
| ![Sign in](docs/screenshots/sign-in.png)                                    | ![Customers on a phone](docs/screenshots/mobile-customers.png)  |

## What is in it

- Sign in and company sign-up, with silent token refresh
- Overview with plan usage and the latest audit log entries
- Customers: search, sort, paging, add, edit and delete in a side panel
- Team: invite members, change roles; navigation follows each role's permissions
- Audit log with filters and a before/after view of every change
- CSV import with live progress and per-line errors, and CSV export
- Plan page with limits, included features and plan switching

## Accessibility

Keyboard focus is always visible (amber ring), dialogs trap focus and close on Escape,
tables have captions, progress and usage use `role="progressbar"` / `role="meter"`,
saves are announced through a live region, and `prefers-reduced-motion` turns every
transition off.

## Running locally

```bash
npm install
npm run dev
```

Without `VITE_API_URL` the panel runs against a mock of the API inside the browser
(Mock Service Worker), so it works on its own. Sign in with `owner@demo.test` /
`password`. To use the real backend:

```bash
VITE_API_URL=http://localhost:8080/api/v1 npm run dev
```

All requests go through `src/lib/api.ts`: it adds the token, retries once after
refreshing an expired token (concurrent requests share one refresh), and turns error
responses into an `ApiError` with per-field messages for forms.

## Scripts

| Command          | What it does                    |
| ---------------- | ------------------------------- |
| `npm run dev`    | Vite dev server                 |
| `npm run build`  | Type check and production build |
| `npm test`       | Unit and component tests        |
| `npm run lint`   | ESLint                          |
| `npm run format` | Prettier                        |

## Roadmap

- [x] Project setup, design tokens, CI
- [x] API client and authentication
- [x] App shell and dashboard
- [x] Data tables with filters
- [x] Forms, users and plan page
- [x] Bulk import and export
