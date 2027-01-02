// What the shopping list widget shows (outside/listWidget.ios.tsx). It can't fetch: it shows
// what Soupson last saw, which is live while the app is open.
import { colors } from '@shared/design/tokens'
import { groupByCategory } from '@shared/pantryHelper'
import type { PantryItem } from '@shared/types'

/** More than the largest widget has room for. */
const MOST_ITEMS = 12
const DAY_MS = 24 * 60 * 60 * 1000

interface WidgetColors {
    surface: string
    ink: string
    dim: string
    mark: string
    accent: string
}

export interface ListWidgetProps {
    /** What's left to buy, in the list's own order. */
    items: string[]
    /** How many there are in all. */
    count: number
    /** Shown instead of the items when there are none. */
    note: string
    /** Not seen for a day, so others may have changed it. */
    old: boolean
    light: WidgetColors
    dark: WidgetColors
}

const widgetColors = (theme: typeof colors.light): WidgetColors => ({
    surface: theme.surface,
    ink: theme.ink,
    dim: theme.ink60,
    mark: theme.ink40,
    accent: theme.accent,
})

const look = { light: widgetColors(colors.light), dark: widgetColors(colors.dark) }

export function listWidgetProps(items: PantryItem[]): ListWidgetProps {
    const toBuy = groupByCategory(
        items
            .filter((it) => it.isInShoppingList && !it.isInStock)
            .sort((a, b) => a.name.localeCompare(b.name)),
    ).flatMap((group) => group.pantryItems)
    return {
        items: toBuy.slice(0, MOST_ITEMS).map((it) => it.name.toLowerCase()),
        count: toBuy.length,
        note: 'nothing to buy',
        old: false,
        ...look,
    }
}

export const signedOutWidgetProps: ListWidgetProps = {
    items: [],
    count: 0,
    note: 'sign in to see your list',
    old: false,
    ...look,
}

/** The widget from now on: the list, and a day after it was last seen, a note that it may
 *  be out of date. */
export function listWidgetTimeline(items: PantryItem[], seenAt: number, now = Date.now()) {
    const props = listWidgetProps(items)
    const oldAt = seenAt + DAY_MS
    if (oldAt <= now) return [{ date: new Date(now), props: { ...props, old: true } }]
    return [
        { date: new Date(now), props },
        { date: new Date(oldAt), props: { ...props, old: true } },
    ]
}
