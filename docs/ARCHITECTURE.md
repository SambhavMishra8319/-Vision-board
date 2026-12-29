# Architecture

## Request flow

- **Reads** happen in Server Components through `features/*/queries.ts`, using a Supabase client that carries the user's session, so row level security applies. The journal is the exception: it uses TanStack Query and `GET /api/journal` for infinite scrolling.
- **Writes** are server actions wrapped in `runAction` (`src/lib/action.ts`): validate with Zod, check the user, run, refresh. Users see friendly messages; database errors are only logged.
- **`src/proxy.ts`** refreshes the session and redirects signed-out visitors. It is a convenience, not the security boundary. Pages, actions and handlers check the user again, and the database enforces ownership.

## The studio

A board is one JSON document (`features/studio/lib/schema.ts`): size, background and an ordered list of elements. Everything derives from it:

- `operations.ts` holds pure functions that return a new document; `history.ts` provides undo and redo.
- `canvas-stage.tsx` renders it with Konva. `board-preview.tsx` renders it as HTML for covers, so there are no thumbnails to store or keep in sync.
- `autosave.ts` debounces changes and sends one save at a time to `PUT /api/boards/[id]`, with retries. Each save names the version it is based on. If the board changed elsewhere the server answers 409 and the user chooses which version to keep.
- Unsaved work is also kept in `localStorage` and offered back after a crash or reload. Drafts are cleared at logout.

Photos are resized in the browser and uploaded to private storage. Documents store paths, and signed URLs are created when a board is opened.

## Decisions

| Decision | Reason |
|---|---|
| No service-role key in the app | Nothing on the server can bypass row level security. Account deletion uses a narrow database function |
| Goal progress calculated by triggers | It stays right whichever client writes |
| Dates stored as calendar days, "today" from the profile timezone | Streaks and due dates match the user's day |
| Charts use one hue with a table view | Readable without relying on color |
| Assistant behind a small provider interface | Works with any OpenAI-compatible server or the Claude API. Replies are validated, and nothing is invented if a provider is missing or fails |
