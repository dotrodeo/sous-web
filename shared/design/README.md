# Design system

One look for the web app (Sous) and the phone app (Soupson). The values are in
[`tokens.ts`](tokens.ts), and both apps read them:

|                   | Web app                                    | Soupson                    |
| ----------------- | ------------------------------------------ | -------------------------- |
| Values            | CSS variables in `src/tokens.css`          | `native/src/theme.ts`      |
| A color           | `var(--accent)`                            | `useTheme().accent`        |
| Text              | `var(--text-body)`, `var(--weight-…)`      | `type('body', 'semibold')` |
| Spacing and radii | `var(--space-md)`, `var(--radius-card)`    | `space.md`, `radius.card`  |
| Components        | classes in `src/ui.css`, `src/components/` | `native/src/components/`   |

To change a value, edit `tokens.ts` and run `npm run tokens`, which rewrites
`src/tokens.css`. Tests fail if that file is out of date, or if either app sets a color,
font size, weight, radius or (on the web) gap of its own. If nothing fits, use the nearest
token before adding one.

## Rules

- **Yellow is the header, blue is the action.** One yellow curve at the top of a screen,
  with its round buttons hanging from the edge. Blue marks what you can do or have chosen.
  At most one filled blue button competes for attention.
- **Green, yellow and coral are statuses**: in stock, low or partly ready, and out of date,
  failed or deleting. Say it in words or an icon too, never by color alone.
- **`ink` for what you read, `ink60` for what explains it, `ink40` for what you could miss**:
  placeholders, counts and quiet icons. `ink40` is too faint for anything needed.
- **Text on a fill**: `onBrand` on yellow, `onAccent` on blue, green, coral and `inverse`.
- **Type**: one `page` title per screen; `heading` for sheets and sections; `body` for rows,
  fields and buttons; `small` for labels and summaries; `caption` for badges. Names in a list
  are medium, buttons and section names semibold, titles bold.
- **Words** are short and say what happens. Never a streak, a score or a backlog.
- **Everything shows in lowercase**, names people typed included: `body` in `src/index.css`
  and `type()` in `native/src/theme.ts` do it, and the saved text keeps its case. Fields show
  what was typed. Where case matters, such as a share code, set `text-transform: none`. Alerts
  are the phone's own, so lowercase a name before putting it in one.
- **Shape**: cards `card`, fields and buttons `control`, sheets and empty states `sheet`,
  anything chosen from a set (chips, segments, search, save) `pill`.
- **Touch**: at least `size.tap` (44) each way, counting the space around it.
- **Motion**: `fast` for color and press, `slow` for movement, nothing that loops except
  while something is working. Respect reduced motion.

## Components

| What             | Web app                               | Soupson                   |
| ---------------- | ------------------------------------- | ------------------------- |
| Screen header    | `.blob`, `.page-head`                 | `TabScreen`               |
| Round button     | `.fab`, `.btn-round`, `.picker-close` | `RoundButton`             |
| Main button      | `.btn-primary`, `.submit`             | `Button`                  |
| Second button    | `.btn-outline`                        | `Button look="soft"`      |
| Save             | `SaveButton`                          | `Button shape="pill"`     |
| Delete, sign out | `.sheet-delete`                       | `Button look="danger"`    |
| Text button      | `.clear-checked`, `.btn-text`         | `Button look="plain"`     |
| Segmented choice | `.seg`, `.mode-toggle`                | `Segmented`               |
| Chip             | `.chip`                               | `Chip`                    |
| Field and label  | `.field`, `.sheet-label`              | `Field`, `Label`          |
| Search           | `.search-bar`                         | `SearchField`             |
| Section and rows | `.cat-group-head`, `.cat-card`        | `SectionTitle`, `CardRow` |
| Check, stock     | `.check-circle`, `.stock-dot`         | `Mark`                    |
| Badges           | `.qty-badge`, `.low-badge`            | `Badge`                   |
| Icon square      | `.cart-badge`, `.expiring-badge`      | `Tile`                    |
| Setting row      | `.toggle-row`                         | `SettingRow`              |
| Sheet            | `BottomSheet`                         | `Sheet`                   |
| Timers, syncing  | `TimersDock`, `OfflineStatus`         | `TopNotes`                |
| Rows to reorder  | `Sortable`                            | `SortableRows`            |
| Nothing here     | `.empty-state`                        | `EmptyNote`               |

## Where the apps differ on purpose

- Soupson uses the phone's own tab bar, switch, date picker, alerts and sheet gestures.
- Its icons are the phone's (SF Symbols, Material Symbols), in the outlined shapes closest
  to the web app's. The same thing has the same icon in both: cart, fridge, repeat, gear.
- The web app's save button has a ring while it saves. Soupson saves to the phone at once,
  so it has nothing to wait for.
- The web app has desktop layouts from 900px up.
