// The whole offline story with a pretend phone: change the list with no signal, close
// the app, open it again, come back online.
import { MutationObserver, QueryClient, onlineManager } from '@tanstack/react-query'
import {
    persistQueryClientRestore,
    persistQueryClientSubscribe,
} from '@tanstack/react-query-persist-client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ApiClient } from '@shared/api'
import { PANTRY_PATCH, registerListChanges, withPendingChanges } from '@shared/offline'
import type { Pantry } from '@shared/types'
import { createSavedCopy } from '../src/lib/savedCopy'
import { SessionNotReadyError } from '../src/lib/session'

function phone() {
    const files = new Map<string, string>()
    return {
        getItem: async (key: string) => files.get(key) ?? null,
        setItem: async (key: string, value: string) => void files.set(key, value),
        removeItem: async (key: string) => void files.delete(key),
        files,
    }
}

const pantry = () =>
    ({ id: 3, pantryItems: [{ id: 1, name: 'milk', isInStock: false }] }) as unknown as Pantry

/** Starts the app on this phone, with this answer from soupi for a list change. */
async function start(storage: ReturnType<typeof phone>, post: () => Promise<unknown>) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
    registerListChanges(queryClient, { post } as unknown as ApiClient)
    const saved = createSavedCopy(storage, 1)
    const options = { ...saved.persistOptions, queryClient }
    await persistQueryClientRestore(options)
    const close = persistQueryClientSubscribe(options)
    const milk = () => queryClient.getQueryData<Pantry>(['pantry', 7])?.pantryItems?.[0]
    const checkMilk = () =>
        void new MutationObserver<unknown, Error, object>(queryClient, {
            mutationKey: PANTRY_PATCH,
        })
            .mutate({
                householdId: 7,
                pantryId: 3,
                patch: { id: 1, name: 'milk', isInStock: true },
            })
            .catch(() => {})
    const savedText = () => storage.files.get('soupson-cache') ?? ''
    return { queryClient, saved, close, milk, checkMilk, savedText }
}

describe('the saved copy', () => {
    afterEach(() => onlineManager.setOnline(true))

    it('keeps a change made offline through a restart, then sends it', async () => {
        const storage = phone()
        const post = vi.fn(async () => ({}))
        onlineManager.setOnline(false)
        const first = await start(storage, post)
        first.queryClient.setQueryData(['pantry', 7], pantry())
        first.checkMilk()
        await vi.waitFor(() => expect(first.savedText()).toContain('"isPaused":true'))
        first.close()

        const second = await start(storage, post)
        expect(second.milk()?.isInStock).toBe(true)
        expect(post).not.toHaveBeenCalled()
        // A reload from the server doesn't undo it while it waits.
        const reloaded = withPendingChanges(second.queryClient, 7, pantry())
        expect(reloaded.pantryItems![0].isInStock).toBe(true)

        onlineManager.setOnline(true)
        await second.queryClient.resumePausedMutations()
        expect(post).toHaveBeenCalledTimes(1)
        expect(second.queryClient.isMutating()).toBe(0)
        expect(withPendingChanges(second.queryClient, 7, pantry())).toEqual(pantry())
        await vi.waitFor(() => expect(second.savedText()).toContain('"mutations":[]'))
        second.close()
    })

    it('sends a change again if the app was closed while sending it', async () => {
        const storage = phone()
        const first = await start(storage, () => new Promise(() => {}))
        first.queryClient.setQueryData(['pantry', 7], pantry())
        first.checkMilk()
        await vi.waitFor(() => expect(first.savedText()).toContain('"isPaused":true'))
        first.close()

        const post = vi.fn(async () => ({}))
        const second = await start(storage, post)
        await second.queryClient.resumePausedMutations()
        expect(post).toHaveBeenCalledTimes(1)
        second.close()
    })

    it('keeps trying while Clerk has no token yet', async () => {
        const post = vi
            .fn(async () => ({}))
            .mockRejectedValueOnce(new SessionNotReadyError() as never)
        const app = await start(phone(), post)
        app.queryClient.setQueryData(['pantry', 7], pantry())
        app.checkMilk()
        await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2), 3000)
        app.close()
    })

    it('forgets everything on sign-out', async () => {
        const storage = phone()
        onlineManager.setOnline(false)
        const app = await start(storage, async () => ({}))
        app.queryClient.setQueryData(['pantry', 7], pantry())
        app.checkMilk()
        await vi.waitFor(() => expect(app.savedText()).toContain('milk'))
        await app.saved.clear(app.queryClient)
        await new Promise((resolve) => setTimeout(resolve, 20))
        expect(app.savedText()).not.toContain('milk')
        app.close()
    })
})
