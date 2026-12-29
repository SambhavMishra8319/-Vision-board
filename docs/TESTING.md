# Testing

| Suite | Command | Needs |
|---|---|---|
| Unit and component | `npm test` | nothing |
| Integration | `npm run test:integration` | a test Supabase project |
| End to end | `npm run test:e2e` | the same, plus `npx playwright install chromium` |

Integration and E2E tests **create and delete accounts**. By default they use the local stack (`npm run db:start`). To use a separate test project, set `TEST_SUPABASE_URL`, `TEST_SUPABASE_PUBLISHABLE_KEY`, `TEST_SUPABASE_SECRET_KEY` and `TEST_SUPABASE_ALLOW_REMOTE=yes`. Never point them at production. Without that last variable, non-local databases are refused. The signup and password reset E2E tests also need a Mailpit address in `TEST_MAILPIT_URL`.

E2E tests build the app and serve it on port 3217, so that port must be free. Afterwards, run `npm run build` again before `npm start`, because the test build contains the test site URL.

## Coverage

- **Unit**: canvas operations, undo, autosave and conflicts, streaks, analytics, timezones, validation, redirects, server action and API authorization, AI replies, key forms.
- **Integration**: isolation between users for every user-owned table except photo metadata, storage ownership, progress triggers, duplicate check-ins, board versions, account deletion.
- **E2E**: signup by email, onboarding, password reset, studio editing, uploads and export, offline recovery and conflicts, every module, settings and account deletion, phone layouts.

## Not covered

Google sign-in, a live AI provider, and browsers other than Chromium.
