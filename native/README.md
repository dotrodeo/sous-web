# Soupson

Soupson's iPhone and Android app, built with Expo (SDK 58) and TypeScript. It uses
the same accounts, households and soupi server as the web app, and shares its logic
through [`../shared`](../shared).

It does what the web app does, except the demo: the list, the pantry, recipes, cook mode, the
plan, meal ideas and settings. It opens without a connection, and the list and the pantry can be
changed without one; changing anything else needs one.

## Run it on an iPhone

You need a Mac with Xcode, signed in to an Apple developer account (Xcode > Settings >
Accounts), and an iPhone connected by cable with Developer Mode on.

1. In the Clerk dashboard for the environment you're using, turn on **Native API**
   (Configure > Native applications).
2. `cp .env.example .env.local` and fill in the Clerk publishable key: the same one as
   the web app's for that environment.
3. `npm install`
4. `npm run ios:release`, then pick the iPhone. The first time, Xcode may ask for a
   signing team: open `ios/Soupson.xcworkspace`, choose it under Signing &
   Capabilities, and run the command again.

`npm run ios` installs a development build that reloads as you edit, but it loads its
code from the Mac. Use the release build to try it with no signal.

## Checks

```bash
npm run typecheck
npm test
npm run check-bundle # it builds, with one copy of each library
```

Formatting and lint run from the repository root.

## How it works

- `src/app/`: the routes (Expo Router), which only point at `src/screens/`. Tabs are the
  system's own (`NativeTabs`); `recipe` and `cook` cover the tabs, and the rest are sheets.
  `+native-intent.ts` sends a link shared from another app to the recipe form. The share
  button itself is a second target that `expo-sharing` adds (`app.json`), so changing it needs
  a prebuild.
- `src/theme.ts`: the design system shared with the web app, from
  [`shared/design`](../shared/design/README.md). Screens are made of `src/components/`; a
  test fails if one sets its own color, font size or radius.
- `src/lib/household.ts`: `usePantry()` has the pantry, the list and every way to change
  them. Changes go through the queue in `shared/offline.ts`, including new items, which
  have a negative id until soupi gives them one.
- `src/lib/recipes.ts`: recipes against the pantry. Changes to them (made, matches, swaps)
  need a connection, because sending one twice would count it twice.
- `src/lib/settings.ts`: categories, swaps, and joining or leaving a household, which need a
  connection too.
- `src/lib/signIn.ts`: signing in, creating an account and resetting a password with Clerk, a step
  at a time. Clerk's bot check doesn't run in native apps, so sign-up needs nothing for it.
- `src/screens/DeleteAccountScreen.tsx`: soupi deletes the account (`DELETE /user`, 2.24.0+), its
  sign-in included. The App Store requires this in the app.
  Joining reloads the user, whose household everything else follows.
- `src/components/SortableRows.tsx`: rows dragged by their grips (`react-native-sortables`). It
  scrolls the page while you drag near an edge, through `scroll.ts`, which `TabScreen` and
  `Sheet` fill in. VoiceOver moves a row by swiping up or down on its grip.
- `src/lib/timers.ts` + `cookTimers.ts`: cooking timers. On screen the app rings; otherwise
  a notification the phone scheduled does, with the same sound (`assets/sounds/alarm.wav`,
  under iOS's 30-second limit). `app.json` turns remote notifications off: they need a paid
  Apple account, and nothing here uses them.
- `src/outside/`: what shows outside the app, with `expo-widgets`: the timer on the Lock Screen
  and in the Dynamic Island, and the shopping list widget. Each layout is a function marked
  `'widget'` that iOS runs on its own, so it can use nothing but its props and `@expo/ui`
  (`.ios.tsx`; the `.tsx` beside it is for Android and the web, and must not be a `.ts`, which
  Metro would pick first). `src/lib/lockScreenTimers.ts`
  keeps the Lock Screen in step with the timers, `src/lib/listWidget.ts` says what the widget
  shows and `src/lib/outsideApp.ts` updates it. The widget shows what the app last saw.
- `app-intents/`: "add milk to Soupson", in Swift, compiled into the app by
  `expo-app-intents`. It hands what was said to `src/lib/siri.ts` and waits for it. If iOS had
  closed the app, its JavaScript isn't running, so Siri opens it instead.
- `plugins/withWidgetTarget.js`: puts Jost in the widget extension, and keeps it from clashing
  with the share extension in the Xcode project. Changing it, `app-intents/` or the widgets in
  `app.json` needs a prebuild; changing a layout doesn't.
- `src/lib/session.ts`: who is signed in. The app remembers the last user, so it opens
  with their saved data before Clerk has loaded, and only believes "signed out" while
  online.
- `src/lib/client.ts`: the API client and query cache. `getToken` throws a retryable
  error when there's no usable token, never a 401: a 401 would drop queued changes.
- `src/lib/savedCopy.ts`: the household's data and unsent changes, saved on the phone
  for 30 days and cleared on sign-out. A change that was being sent when the app closed
  is sent again.
- `src/lib/events.ts`: live updates over a streaming fetch, while the app is on screen.
- `src/lib/device.ts`: tells TanStack Query about the connection and foreground.

`ios/` and `android/` are generated (`npx expo prebuild`) and not committed: change
`app.json` instead. Stay on an Expo version that `@clerk/expo` supports.
