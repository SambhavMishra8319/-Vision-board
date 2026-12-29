# Vision Board

*Your vision, in motion.*

Design a vision board, turn it into goals, and back it up with habits, tasks and a journal.

![The studio](docs/screenshots/studio.png)

## Features

- **Studio**: photos, text, quotes and shapes on a Konva canvas. Drag, resize, rotate, layer, undo and redo, zoom, eight templates, autosave, PNG export. Works by touch.
- **Goals and milestones**: progress updates itself as milestones are completed, or can be set by hand.
- **Habits**: weekday schedules, streaks that respect rest days, a calendar for filling in missed days.
- **Tasks**: today, upcoming, overdue and completed views, optionally linked to goals.
- **Journal**: private entries with moods, search and date filters.
- **Dashboard and analytics**: calculated only from the user's own records.
- **Accounts**: email and password, optional Google sign-in, password reset, onboarding, themes, data export, account deletion.
- **Assistant (optional)**: suggests goals and milestones when an AI provider is configured. Off by default.

| Dashboard | Boards | Analytics |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Boards](docs/screenshots/boards.png) | ![Analytics](docs/screenshots/analytics.png) |

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, React Konva, Recharts, TanStack Query, React Hook Form and Zod, Supabase (Postgres, Auth, Storage), Vitest and Playwright.

## Run it locally

You need Node.js 22+ and Docker (for the local Supabase stack).

```bash
npm install
npm run db:start          # starts Supabase and applies the migrations
npx supabase status       # shows the API URL and publishable key
cp .env.example .env.local  # then fill in those two values
npm run dev               # http://localhost:3000
```

Signup requires confirming your email. Locally, messages go to Mailpit at http://127.0.0.1:56324.

For sample data, run `npm run db:seed`. It creates a demo account and prints its password. It only runs against a local database.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Publishable (or legacy anon) key |
| `NEXT_PUBLIC_SITE_URL` | yes | Public origin, used in email links |
| `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_BASE_URL` | no | Assistant, see `.env.example` |

The app never needs a Supabase secret or service-role key. `NEXT_PUBLIC_` values are built into the browser bundle, so rebuild after changing them.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, serve |
| `npm run lint` / `typecheck` | Static checks |
| `npm test` | Unit and component tests |
| `npm run test:integration` | Database, RLS and storage tests |
| `npm run test:e2e` | Browser tests against a production build |
| `npm run db:start` / `db:stop` / `db:reset` / `db:seed` | Local Supabase. `db:reset` erases local data |

## Project structure

```
src/app          routes, layouts, API handlers
src/features     one folder per module: UI, schemas, queries, server actions
src/components   shared and shadcn/ui components
src/lib          Supabase clients, auth, dates, validation, AI provider
android          Android app wrapper
supabase         local config and SQL migrations
tests            unit, integration, e2e
```

## More

- [Architecture](docs/ARCHITECTURE.md)
- [Database and security](docs/DATABASE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Android app](docs/ANDROID.md)
- [Testing](docs/TESTING.md)

## Known limits

- Boards are private. Public sharing is not built.
- Reminders appear inside the app only.
- There are no payments. "Pro" is shown as coming later, and no plan limits are enforced.
- The assistant's rate limit is kept in memory per server instance.
