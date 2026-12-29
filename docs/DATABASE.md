# Database

Migrations live in `supabase/migrations` and run in order: schema, functions, row level security, storage.

## Tables

| Table | Holds | Notes |
|---|---|---|
| `profiles` | name, timezone, theme, preferences | created by a signup trigger |
| `vision_boards` | title, category, `canvas` JSON, `version` | version rises when the canvas changes |
| `board_assets` | uploaded photo metadata | belongs to a board |
| `goals` | status, progress, dates, optional board | deleting a board keeps its goals |
| `milestones` | steps in a goal | drive goal progress |
| `habits`, `habit_logs` | schedule, one row per completed day | unique per habit and date |
| `tasks` | due date, priority, optional goal | |
| `journal_entries` | text, mood, date | |
| `subscriptions` | plan | users can read it but not change it |

## Security

- Row level security is on for every table. Users reach only rows where `user_id` (or `id` for profiles) is their own. Visitors have no table access.
- Foreign keys between user tables include `user_id`, so a record cannot point at another user's data.
- The `board-assets` and `avatars` buckets are private. File paths start with the owner's id, and policies check it. Only PNG, JPEG and WebP are accepted.
- `delete_own_account()` deletes only the calling user.

`tests/integration/database.test.ts` checks these rules against a real database.

## Changing the schema

```bash
npx supabase migration new describe_the_change
npm run db:reset                                       # erases local data, reapplies everything
npx supabase gen types typescript --local > src/types/database.ts
```

Never edit a migration that has been applied to a shared project. Add a new one.
