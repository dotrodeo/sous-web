// The household's data and any unsent list changes, saved on the phone so the app
// opens and works without a connection. What's kept is decided in shared/offline.ts.
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import type { Mutation, Query, QueryClient } from '@tanstack/react-query'
import type {
    PersistedClient,
    PersistQueryClientOptions,
} from '@tanstack/react-query-persist-client'
import { keepOffline } from '@shared/offline'

/** Long enough to come back to after a month of not cooking. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000
/** Bump only when the saved data's shape changes; it discards unsent changes too. */
const CACHE_VERSION = '1'

export interface Storage {
    getItem: (key: string) => Promise<string | null>
    setItem: (key: string, value: string) => Promise<unknown>
    removeItem: (key: string) => Promise<void>
}

/** A change that was being sent when the app was closed may not have arrived. Saved as
 *  paused, it's sent again next time; list changes are safe to repeat. */
export function serializeClient(client: PersistedClient): string {
    const mutations = client.clientState.mutations.map((m) => ({
        ...m,
        state: { ...m.state, isPaused: true },
    }))
    return JSON.stringify({ ...client, clientState: { ...client.clientState, mutations } })
}

export function createSavedCopy(storage: Storage, throttleTime = 250) {
    const persister = createAsyncStoragePersister({
        storage,
        key: 'soupson-cache',
        throttleTime,
        serialize: serializeClient,
    })
    const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
        persister,
        maxAge: MAX_AGE_MS,
        buster: CACHE_VERSION,
        dehydrateOptions: {
            shouldDehydrateQuery: (q: Query) =>
                q.state.data !== undefined && keepOffline(q.queryKey),
            shouldDehydrateMutation: (m: Mutation) => m.state.status === 'pending',
        },
    }
    /** Forgets the saved copy and anything unsent (sign-out, or another account). */
    async function clear(queryClient: QueryClient) {
        queryClient.getMutationCache().clear()
        queryClient.clear()
        await persister.removeClient()
    }
    return { persistOptions, clear }
}
