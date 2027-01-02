# sous-web

The web client for **Soupson** (called Sous until January 2027), a shared household
cooking app (recipes, meal plan, pantry, shopping list). It's an installable PWA. Its
iPhone and Android app (Expo), also just "Soupson" in these docs, is being built in
`native/`. The old iOS app (`sous-swift`) is retired. Code comments that cite
`sous-swift` files explain where the logic came from; they aren't a spec to stay in
sync with. Names nobody sees still say sous on purpose: the repo, containers, hosts, and
saved-data keys such as `sous-theme`. Renaming a key would lose what devices have saved.

The backend is **soupi** (`dotrodeo/soupi`): REST plus a per-household SSE stream,
with Clerk for auth.

## Stack

Vite + React 19 + TypeScript, TanStack Query for server state, React Router,
`@clerk/clerk-react`, `vite-plugin-pwa`, `lucide-react` icons. Plain CSS, no CSS
framework. `shared/` and `native/` have tests (Vitest); the web UI has
none. CI runs format, lint, tests, build and a Docker build, and checks the native app.

## Layout

- `shared/`: code the web app and Soupson both use, imported as `@shared/…`: the API
  client, endpoints, types, live-update events, queued list changes, matching,
  planning and search. Plain TypeScript that runs in a browser and in React Native:
  no DOM, no `import.meta`, no runtime dependencies (types only from TanStack Query,
  so each app uses its own copy). Tests are in `shared/tests/`.
- `native/`: Soupson. Its own `package.json` and lockfile; see `native/README.md`.
- `shared/api.ts` + `src/lib/api.ts`: fetch client. It adds `Authorization: Bearer <Clerk JWT>` to
  every request and throws `ApiError` (with `status`) on non-2xx. `useApi()` binds
  it to the current Clerk session.
- `shared/services.ts`: typed endpoint functions, grouped by resource.
- `shared/types.ts`: API types. Keep them in sync with soupi's Prisma models and
  Zod schemas. soupi silently drops fields its schema doesn't know, so a field added
  here without the backend change is lost without an error.
- `src/hooks/`: query and mutation hooks. Query keys are
  `[resource, householdId, ...]` (`recipes`, `recipe`, `recipeTags`, `pantry`,
  `categories`, `plan`), plus `['user']`.
- `src/hooks/useUser.ts`: `GET /user`, falling back to `POST /user/sync` **only on
  404**. Falling back on other errors caused a request storm (sync broadcasts
  `user_update`, which refetches `['user']`), so keep that guard.
- `src/hooks/useHouseholdEvents.ts` + `src/lib/sse.ts`: SSE over fetch
  (`@microsoft/fetch-event-source`, because native `EventSource` can't send the
  auth header). Events invalidate the matching query keys. Add a case here when
  soupi gains a new event type.
- `src/pages/`: one file per screen. `src/components/`: app shell (bottom nav on
  mobile, sidebar at 900px and up), bottom sheets, icons, QR join scanner.
- `shared/cooking.ts` (how a recipe's ingredients stand, "I made this"), `shared/recipeList.ts`
  (rows, search and sort for the list), `shared/plan.ts` (the plan's days and what's on them),
  `shared/recipeEdit.ts` (the recipe form: what it holds, importing into it, what it sends),
  `shared/swapGroups.ts`, `shared/mealIdeas.ts`, `shared/categories.ts` and
  `shared/timers.ts` (what a timer is) hold what both apps' screens do.
- `src/lib/timers.ts`: app-wide cooking timers (a small store read with
  `useSyncExternalStore` in `src/hooks/useTimers.ts`). Countdowns are computed from
  each timer's end time, because browsers throttle timers in background tabs. The
  alarm (`public/sounds/alarm.mp3`) is unlocked on the tap that starts a timer, as
  iOS requires (restored timers unlock on the next tap). Timers are saved in
  localStorage, so they survive a reload or iOS closing the app.
- Ingredient matching (#39): `shared/recipeHelper.ts` matches each recipe
  ingredient to a pantry item, first by the household's ingredient links (soupi
  `/ingredient-links`, keyed by `ingredientKey()`: the parsed item or the line,
  normalized like soupi does), then by name, word by word (`shared/ingredientMatch.ts`:
  the last word must match and every word of the pantry item's name must appear,
  so "tomato sauce" never matches "tomato paste"). A link with no pantry item means
  "always have" (`untracked`): counted as available, skipped by "shop for the
  plan". A `noMatch` link means "not in my pantry": only an item with the
  ingredient's own name matches it. Pass the links (`useIngredientLinks`) wherever
  you match or count.
- Swap groups: ingredients the household uses in place of each other (soupi
  `/swap-groups`, `hooks/useSwapGroups.ts`, Settings › swaps). When an ingredient
  isn't in stock, `matchIngredientsToPantry` sets `swap` to the first of its group
  that is; it counts as available, so pass the groups wherever you pass the links,
  and use `itemToUse(m)` for the pantry item to shop for or mark used.
  `Recipe.noSwaps` turns it off for an ingredient of one recipe.
- Optional ingredients (#60): `Ingredient.optional`. Count availability with
  `recipeAvailability()` (have/need over required ingredients only), never
  `ingredients.length`; `shared/planShopping.ts` skips optional and untracked ones. In
  the editor a row's flag follows its text ("…, optional") until set by hand
  (`optionalSet`); phones toggle it from a ⋯ menu, desktop from a pill.
- Search (#40, #43): `shared/recipeSearch.ts`. Every word must appear in the name, an
  ingredient (or the pantry item it's linked to) or the notes.
- Recipe import: `GET /recipes/scrape` fills the editor (`RecipeImport`, including
  `notes`, `optionalIngredients` and `source`). A new recipe saves `source`; edits
  never send it, so it isn't cleared. `shared/recipeSource.ts` turns it into the
  "from site.com" link, for http(s) addresses only.
- Plan meals (#67): planned meals that aren't recipes (`Meal`: a name and
  `MealItem`s pointing at pantry items, with `optional`). They come on `PlanDay.meals`
  (absent from older soupi, so use `?? []`); `hooks/useMeals.ts` and
  `components/MealSheet.tsx` (view, edit or create, and "I made this").
  `shared/meals.ts` counts availability (required items; low counts as in stock) and
  picks suggestions (meals not on the plan). `shared/planShopping.ts` includes meals.
- Meal ideas (AI): in add to plan › "a meal" (`components/MealIdeas.tsx`), for
  users with `User.aiEnabled` (`useAiEnabled()`; an admin sets it in soupi 2.11.0+).
  Dish ideas from soupi `POST /meal-ideas` with an optional short steer
  (`hooks/useMealIdeas.ts`). Picking one saves it as a `Meal` from its `uses` and
  adds it to the day being planned. Missing optional extras go on the list by name;
  "not for us" dismisses.
- Demo mode: `/demo` (and "try the demo" on the sign-in screen) asks soupi
  `POST /demo` for a throwaway household with sample data and a demo token
  (`lib/demo.ts`, kept in localStorage until it expires after 24 h or is left).
  `hooks/useSession.ts` returns the demo session when there is one, else Clerk's:
  use it, not Clerk's `useAuth()`, for the signed-in state, user id or token. A 401
  on a demo token ends the demo. `components/Demo.tsx` has the start screen, the
  welcome note and the sidebar note; settings hides sharing and joining in a demo.
- Notes (#43): one free-text field per recipe, edited in the editor. "I made this"
  sends a dated line (`shared/notes.ts`) that soupi appends.
- `src/components/Sortable.tsx`: drag-and-drop reordering (dnd-kit) for the
  editor's ingredient and step rows, with keyboard support.
- Offline (#38): `src/lib/offline.ts` saves the TanStack Query cache to
  localStorage (`PersistQueryClientProvider` in `main.tsx`; household data and the
  user, 24 h); `shared/offline.ts` defines the queued item patch (`PANTRY_PATCH`): optimistic,
  paused offline, run one at a time in order, retried on network errors, saved
  across reloads. Soupson also queues new items (`newLocalId()`, `addedAs`) and edits this
  way; the web app still saves those directly. Its mutationFn is registered by `OfflineSync`
  (`components/OfflineStatus.tsx`), so use `useMutation({ mutationKey:
PANTRY_PATCH })` for list check-offs. "Clear checked" is one queued change too
  (`LIST_CLEAR`, soupi 2.18.0+ `POST …/shopping-list/remove`): the whole batch in
  one request, halved on each retry. The pantry reloads once the queue is empty.
  Sign-in (Clerk) needs the network, so a cold start offline shows
  `OfflineStartNotice`. Sign-out and an account change clear the saved copy.
- Timer alerts (web push, #22): `src/lib/push.ts` subscribes the device (on the
  first timer tap, or the Settings switch) and registers it with soupi;
  `timers.ts` registers each running timer (`PUT /timers/:id`) and cancels it when
  stopped or when the page rings it on screen. soupi pushes when a timer ends.
  `public/push-sw.js` (imported into the generated worker) shows the notification
  on Chrome/Firefox; Safari 18.4+ shows our Declarative Web Push payload itself.
  Every push must show a notification, or Safari revokes the subscription. On
  iPhone, push works only in the app added to the Home Screen.
- `public/icons/`: the logo SVGs and the PNG icons, all generated by
  `CHROME_PATH=<chrome binary> node scripts/generate-icons.mjs` from one vector
  source. `<Logo>` in `src/components/Icons.tsx` draws the same mark in the UI.
- `src/components/SaveButton.tsx`: use it for every save. Pass `onSave` returning
  the save's promise (`mutation.mutateAsync(...)`) and do the close or navigation
  in `onSaved`, which runs after the green check has shown. It handles the
  saving ring, double-submit blocking, the error ("retry") state and screen
  reader announcements. For Enter-to-save, click it through a ref.
- Design system: `shared/design/` has the one set of values (colors for light and dark,
  type, spacing, radii, shadows, motion) and, in its README, the rules for both apps.
  Change `tokens.ts`, then run `npm run tokens` to rewrite `src/tokens.css` (never edit
  that by hand). Tests fail on a raw color, font size, weight, radius or gap in either app.
- `src/index.css`: the page reset; it imports `src/tokens.css` (`--brand`, `--text-body`, …).
  `src/ui.css`: layout and shared primitives. Mobile-first. On desktop (900px and
  up) every page's `.content` is 900px wide, and the settings pages add
  `.content.narrow` (a centred 600px column). Page headers share one block of
  rules at the end of `ui.css` ("Desktop layout (#61)"): 44px titles, 48px header
  buttons on the title line. Use those classes for a new page rather than its own
  sizes.
- On-screen keyboard: `lib/viewport.ts` tracks the visible part of the screen
  (`visualViewport`) as `--vv-top`/`--vv-height` and sets `html[data-keyboard]`.
  Every `.sheet-overlay`, `.made-overlay` and `.modal-backdrop` is sized to it, so a
  new sheet or pop-up gets this by using those classes; the focused field is
  scrolled into view.
- iPhone safe areas and the status bar (#58): the yellow header (`.blob`) pads for
  `safe-area-inset-top`, and full-screen overlays must too. In the installed app,
  iOS 27 colours the status bar from `.status-strip` (`index.html`), an invisible
  fixed strip: yellow while a `.blob` reaches the top, the page colour once it has
  scrolled away (`lib/statusBar.ts`), blue in cook mode. Don't bring back
  `black-translucent` or put a `backdrop-filter` on it: iOS then adds a frosted blur.

Conventions: Prettier with 4-space indent and no semicolons (2 spaces for
JSON/YAML/Markdown), single quotes, 100-char lines. UI copy is lowercase.

## Checks

```bash
npm run format:check # native/ too
npm run lint         # native/ too
npm test             # shared/
npm run build        # tsc -b && vite build
```

In `native/`: `npm run typecheck` and `npm test`. A change in `shared/` affects both
apps, so check both.

## Workflow

`main` is protected: every change goes through a pull request, CI (`Format, lint, build` and `Docker image builds`) must
pass, and the branch must be up to date with `main`. The rules apply to admins too,
so pushing to `main` directly is rejected.

1. Branch off `origin/main` (in a worktree, not the deploy checkout), commit, push,
   and open a PR. Every prod deploy is a release: if the PR will be deployed, bump
   `version` in `package.json` (semver) in the same PR, with
   `npm version <x.y.z> --no-git-tag-version` so the lockfile matches.
2. When CI passes, merge it with a merge commit and delete the branch. If `main`
   moved in the meantime, run `gh pr update-branch <n> --rebase` and wait for CI
   again.
3. Release: tag the merge commit and publish it:
   `git tag vX.Y.Z <merge-sha> && git push origin vX.Y.Z && gh release create vX.Y.Z --generate-notes`.
4. Deploy is automatic (see [Deploy](#deploy)): the merge deploys dev, and
   publishing the release deploys prod. Check dev before publishing the release.

## Environment

`VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_BASE_URL` are **build-time**: Vite inlines
them, so each environment is its own image and changing either needs a rebuild.
Both are public by design, but the `.env.*` files also hold the tunnel token, so
never print or commit them. `VITE_API_BASE_URL` must be the soupi environment's
**public** URL, because the browser calls it directly.

## Deploy

Deploys run on a self-hosted GitHub Actions runner on `compute` (labels
`self-hosted, compute, sous-web`), from `.github/workflows/deploy.yml` and
`scripts/ci-deploy.sh`:

- A push to `main` deploys **dev** (unless it only changes `native/`). Publishing a release deploys **prod** from its
  tag. "Run workflow" (Actions > Deploy) deploys any ref to dev, or a `vX.Y.Z` tag
  to prod (redeploy or roll back).
- The workflow never runs for pull requests, and it must stay that way: the runner
  has Docker on compute. Don't add `pull_request` triggers or use the
  `self-hosted` label in other workflows.
- The `.env.*` files stay on compute in `DEPLOY_ENV_DIR` (default
  `/home/souper/git/sous-web`); the script links them into the runner's checkout.
- The script rebuilds only `web`, waits for the healthcheck, and for prod tags
  the image `X.Y.Z` (keeping three) and rolls back to `sous-web:prod-previous` if the
  new container isn't healthy.

The stacks themselves, for working by hand on compute:

Docker Compose, one stack per environment: `sous-web-dev` and `sous-web-prod`,
each with `web` (nginx serving the static build) and `tunnel` (cloudflared).
Container names are `sous_web_<env>_{app,tunnel}`.

- Pass `--env-file .env.dev` or `--env-file .env.prod` on **every** `docker compose`
  command.
- Rebuild only the app: `docker compose --env-file .env.<env> up -d --build web`.
  Avoid `npm run deploy`, which runs `up -d --build` for the whole stack.
- After the prod build, tag the image with the release version:
  `docker tag sous-web:prod sous-web:X.Y.Z`. Keep the last three version images and
  `docker rmi` older ones. Don't version-tag dev images.
- Roll back by pointing `prod` at the previous version's image:
  `docker tag sous-web:<prev> sous-web:prod && docker compose --env-file .env.prod up -d web`.
- The service worker is `autoUpdate` and precaches only the app shell (API and SSE
  are never cached). nginx serves `sw.js`, `index.html` and the manifest with
  `no-cache`, so clients pick up a new build on their next load.
- When a change needs a new soupi field or endpoint, deploy soupi first.
