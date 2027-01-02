// Keeps what shows outside the app up to date: the shopping list widget, and the names
// Siri knows.
import type { QueryClient } from '@tanstack/react-query'
import { listWidget } from '../outside/listWidget'
import { listWidgetTimeline, signedOutWidgetProps } from './listWidget'
import { followPantry } from './pantryWatch'
import { teachSiri } from './siri'

const HOUR_MS = 60 * 60 * 1000

/** Starts watching; call once. */
export function watchPantry(queryClient: QueryClient) {
    let shown = ''
    followPantry(queryClient, (pantry) => {
        teachSiri(pantry?.items ?? [])
        const entries = pantry
            ? listWidgetTimeline(pantry.items, pantry.seenAt)
            : [{ date: new Date(), props: signedOutWidgetProps }]
        // The same list seen again only matters for when it goes out of date.
        const next = JSON.stringify([
            entries[0].props,
            pantry && Math.floor(pantry.seenAt / HOUR_MS),
        ])
        if (next === shown) return
        shown = next
        try {
            listWidget?.updateTimeline(entries)
        } catch {
            // Shown the next time the list changes.
            shown = ''
        }
    })
}
