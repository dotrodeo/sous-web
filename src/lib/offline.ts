// Offline support (#38): the household's data is kept in localStorage so it shows
// at once and survives iOS closing the app, and quick shopping-list changes made
// without a connection are queued and synced, in order, when it's back
// (shared/offline.ts).
//
// Only works once Soupson has started: signing in needs the network (Clerk), so a
// cold start with no signal shows a notice instead (see OfflineStartNotice).
import { onlineManager, type Mutation, type Query, type QueryClient } from '@tanstack/react-query'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client'
import { useSyncExternalStore } from 'react'
import { keepOffline } from '@shared/offline'

// TanStack assumes online until an 'offline' event, which never fires for a page
// that starts without signal; start from what the browser knows.
if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
    onlineManager.setOnline(navigator.onLine)
}

const STORAGE_KEY = 'sous-cache'
/** Bump only when the cached data's shape changes; it discards queued changes too. */
const CACHE_VERSION = '1'
/** Saved data older than this is discarded (and the in-memory cache keeps it as
 *  long, so it's still there to save). */
export const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000

export const persister = createSyncStoragePersister({
    storage: typeof window === 'undefined' ? undefined : window.localStorage,
    key: STORAGE_KEY,
    throttleTime: 1000,
})

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
    persister,
    maxAge: CACHE_MAX_AGE_MS,
    buster: CACHE_VERSION,
    dehydrateOptions: {
        shouldDehydrateQuery: (q: Query) => q.state.status === 'success' && keepOffline(q.queryKey),
        // Queued (paused) list changes survive a reload and sync when back online.
        shouldDehydrateMutation: (m: Mutation) => m.state.isPaused,
    },
}

/** Forgets the saved copy and anything queued (on sign-out, or another account). */
export async function clearOfflineCache(queryClient: QueryClient) {
    queryClient.getMutationCache().clear()
    queryClient.clear()
    await persister.removeClient()
}

/** Whether the browser thinks it's online (navigator.onLine, via TanStack). */
export function useOnline(): boolean {
    return useSyncExternalStore(
        (cb) => onlineManager.subscribe(cb),
        () => onlineManager.isOnline(),
        () => true,
    )
}
