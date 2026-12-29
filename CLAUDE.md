# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository.

## Commands

Package manager and script runner: **Bun** (`bun.lock`). Node >= 22 runs Vite and Vitest.

```bash
bun install
bun run demo              # made-up farm on the local emulators, port 5173 (see below)
bun run local             # local emulators, project of .env.local-develop
bun run dev               # staging Firebase project (.env.develop)
bun run prod              # production Firebase project (.env.production)

bun run build:develop     # tsc + vite build
bun run build:production
bun run preview           # serves dist/; the only way to try the service worker

bun run test --run        # Vitest once; add a path or -t "name" for one test
bun run lint              # Biome: check and fix
bun run lint:check        # what CI runs
```

`bun run test`, not `bun test`: the second one is Bun's own runner and does not read `vite.config.ts`.

**Demo farm.** Nothing leaves the computer. In `../API/functions`: `bun run emulators:demo`, then
`bun run seed:demo` in another terminal (it lists the users and holds their password), then
`bun run demo` here.

## Who uses it

Cowboys and farm owners, many with little practice with technology, on a phone, in the sun, with
gloves or wet hands and poor signal. `PRODUCT.md` says who they are and `DESIGN.md` how it looks.
Read both before changing a screen. In short: one main action per screen, big targets, farm words
("ordeño", "ya no está en la finca"), never a technical term, and nothing that only works with signal
if it can wait.

## Architecture

React 19 + TypeScript + Vite PWA. Firebase is the only backend, through one Cloud Function per
domain; the web never writes to Firestore.

- **`src/api/`** — `client.ts`: `call({ fn, operation, params })`, the query client and the offline
  queue. `hooks.ts`: one query hook per screen need, and `useSave()`. `session.ts`: sign in, sign out,
  profile. `notices.ts`: live notifications and push.
- **`src/store/`** — `useSession` (user and farm, kept on the phone), `useUnsent` (writes the backend
  refused, kept on the phone) and `useUi` (message, question,
  voice, unread notices). Server data lives in TanStack Query, never in a store.
- **`src/components/`** — `Page` / `LoadedPage` (header, back, save bar, loading and error), `fields`
  (inputs), `ui` (buttons, rows, choices), `EarTag`, `AnimalPicker`, `Shell` (navigation).
- **`src/pages/`** — one file per route, `.page.tsx`. Routes in `config/routes.ts`; who may enter in
  `App.tsx`.
- **`src/lib/`** — dates, numbers, milking drafts, schemas. The logic worth testing is here.
- **`src/locales/{spa,eng}.json`** — every text. Keys are type-checked against `spa.json`.

### Writing

Always `const { save, saveNow, saving } = useSave()`:

- `save(call, message)` for almost everything. With no signal (or one so poor that nothing gets
  through) it is queued on the phone, survives closing the app and is sent in order later. Each write
  carries a `requestId`, and the backend does each number once, so repeating is safe.
  If the backend refuses it once the person has moved on, it stays in `useUnsent` (the red bar) to be
  sent again, corrected or deleted.
- `saveNow(call)` only when the answer is needed to go on (a new worker's password). Never queued.

Send only what changed, with the `uuid`. A new animal takes its `uuid` from the phone (`isNew: true`), and
when a write is `queued`, `keepAnimal()` shows it meanwhile.

Never invalidate by hand: a successful write refreshes everything.

### Service worker

`src/sw.ts`, `injectManifest`. Opens every screen offline and shows push. New versions wait until the
person accepts, except once, coming from the version before the redesign (see the comment there).

### Styles

Tailwind 4, tokens in `src/index.css`. Icons: Phosphor through `@iconify/tailwind4`
(`icon-[ph--cow-bold]`). No component library. Oldest browsers: Chrome 111 and Safari 16.4.

## Conventions

- Tabs, single quotes, no semicolons, 100 columns; Biome sorts the imports.
- `@/` is `src/`. Pages end in `.page.tsx`.
- No text in the code: add the key to both files in `src/locales/`.
