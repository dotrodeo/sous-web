import type { QueryClient } from '@tanstack/react-query'
import type { Pantry, PantryItem, User } from '@shared/types'
import { resolveHousehold } from '@shared/user'

export interface SeenPantry {
    items: PantryItem[]
    /** When it was last loaded or changed here (ms). */
    seenAt: number
}

/** Calls back with the household's pantry whenever it changes, and with null once it's
 *  forgotten (sign-out). Changes that come together count as one. */
export function followPantry(
    queryClient: QueryClient,
    onChange: (pantry: SeenPantry | null) => void,
): () => void {
    let waiting: ReturnType<typeof setTimeout> | undefined
    let forgotten = false

    function report() {
        waiting = undefined
        const household = resolveHousehold(queryClient.getQueryData<User>(['user']))
        const state = household && queryClient.getQueryState<Pantry>(['pantry', household.id])
        if (state?.data) {
            onChange({ items: state.data.pantryItems ?? [], seenAt: state.dataUpdatedAt })
        } else if (forgotten && !household) {
            onChange(null)
        }
        forgotten = false
    }

    const unsubscribe = queryClient.getQueryCache().subscribe(({ type, query }) => {
        const resource = query.queryKey[0]
        if (resource !== 'pantry' && resource !== 'user') return
        if (type !== 'added' && type !== 'updated' && type !== 'removed') return
        // Before the saved copy is read back there's nothing either, but nothing was removed.
        if (type === 'removed') forgotten = true
        waiting ??= setTimeout(report, 50)
    })
    return () => {
        clearTimeout(waiting)
        unsubscribe()
    }
}
