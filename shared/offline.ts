// Offline support (#38) that both apps share: which data is worth keeping on the
// device, and the pantry and shopping-list changes (check off, put on or take off, clear
// checked, edit, add an item) that show at once, are queued without a connection, and sync in order when
// it's back. Each app saves the copy and the queue on the device its own way.
//
// Types only from TanStack Query, so each app uses its own copy of the library.
import type { QueryClient } from '@tanstack/react-query'
import { isClientError, type ApiClient, type ApiError } from './api'
import { pantryService } from './services'
import type { Pantry, PantryItem, PantryItemPatch } from './types'

/** Queries worth having offline: the household's data and the signed-in user. */
const OFFLINE_RESOURCES = new Set([
    'user',
    'pantry',
    'categories',
    'recipes',
    'recipe',
    'recipeTags',
    'plan',
    'meals',
    'ingredientLinks',
    'swapGroups',
])

/** Whether a query's data belongs in the copy saved on the device. */
export function keepOffline(queryKey: readonly unknown[]): boolean {
    return OFFLINE_RESOURCES.has(String(queryKey[0]))
}

/** Key of the mutation that changes a pantry item (check off, put on or take off the
 *  list, edit) or adds one. Its defaults are registered by
 *  useOfflineMutations, so queued ones can be replayed after a reload. */
export const PANTRY_PATCH = ['pantry-item-patch'] as const

export interface PantryPatchVars {
    householdId: number
    pantryId: number
    /** The item's id, or for a new item one from newLocalId(). */
    patch: PantryItemPatch & { id: number; name: string }
    /** For an item that was added here and may not have a real id yet: the name it was
     *  added with (PantryItem.addedAs), which finds it on the server. */
    addedAs?: string
}

/** An id for an item added on this device: negative, until the server gives it one. */
export function newLocalId(): number {
    return -(Date.now() * 1000 + Math.floor(Math.random() * 1000))
}

/** Key of the mutation that takes a batch of items off the list ("clear checked").
 *  It extends PANTRY_PATCH, so it shares that one's defaults (retries, and the
 *  queue that keeps list changes in order). */
export const LIST_CLEAR = [...PANTRY_PATCH, 'clear'] as const

export interface ListClearVars {
    householdId: number
    pantryId: number
    itemIds: number[]
    /** PantryItem.addedAs of any items added here, by id. */
    addedAs?: Record<number, string>
}

/** How many items a queued list change covers. */
export function changeCount(vars: ListChange | undefined) {
    return vars && 'itemIds' in vars ? vars.itemIds.length : 1
}

/** soupi's limit for one batch. */
const MAX_CLEAR_BATCH = 200

/** How far each clear has got, kept between its retries. Lost on a reload, which is
 *  fine: resending ids that are already off the list does nothing. */
const clearProgress = new WeakMap<ListClearVars, { left: number[]; size: number }>()

/** Sends the whole batch at once. If that fails, each retry carries on with what's
 *  left in batches half the size, so a bad connection still makes progress. */
async function clearFromList(api: ApiClient, vars: ListClearVars) {
    let progress = clearProgress.get(vars)
    if (!progress) {
        const left: number[] = []
        for (const id of vars.itemIds) left.push(await realId(api, vars, id, vars.addedAs?.[id]))
        progress = { left, size: MAX_CLEAR_BATCH }
    }
    clearProgress.set(vars, progress)
    while (progress.left.length > 0) {
        const batch = progress.left.slice(0, progress.size)
        try {
            await pantryService.removeFromList(api, vars.householdId, vars.pantryId, batch)
        } catch (error) {
            progress.size = Math.ceil(batch.length / 2)
            throw error
        }
        progress.left = progress.left.slice(batch.length)
    }
}

/** The server's ids for items added on this device. Lost when the app closes; then
 *  the name finds them. */
const serverIds = new Map<number, number>()

/** The server's id for an item, adding it first if it isn't there yet. soupi matches an
 *  item without an id by its name, so asking twice doesn't make two. */
async function realId(
    api: ApiClient,
    { householdId, pantryId }: { householdId: number; pantryId: number },
    id: number,
    addedAs = '',
): Promise<number> {
    if (id > 0) return id
    const known = serverIds.get(id)
    if (known) return known
    const item = await pantryService.upsertItem(api, householdId, pantryId, { name: addedAs })
    serverIds.set(id, item.id)
    return item.id
}

async function savePatch(api: ApiClient, vars: PantryPatchVars) {
    const { householdId, pantryId, patch, addedAs } = vars
    const { id, ...fields } = patch
    if (id < 0 && !addedAs && !serverIds.has(id)) {
        const item = await pantryService.upsertItem(api, householdId, pantryId, fields)
        serverIds.set(id, item.id)
        return item
    }
    return pantryService.upsertItem(api, householdId, pantryId, {
        ...fields,
        id: await realId(api, vars, id, addedAs),
    })
}

type ListChange = PantryPatchVars | ListClearVars

/** An item with a patch on it, following soupi's rules for stock: an item that's out has
 *  no expiry date and isn't low, and a restocked one isn't low unless it says so. */
function patchItem(item: PantryItem, patch: PantryItemPatch, pantry: Pantry): PantryItem {
    const next = { ...item, ...patch }
    if (patch.isInStock === false) next.expiresAt = null
    if (patch.isInStock != null && !patch.isLow) next.isLow = false
    if (patch.isInStock !== false && patch.isLow) next.isInStock = true
    if (patch.categoryId != null && patch.categoryId !== item.category?.id) {
        next.category = pantry.itemCategories?.find((c) => c.id === patch.categoryId) ?? null
    }
    return next
}

const NEW_ITEM = {
    quantity: null,
    isInStock: false,
    isLow: false,
    isFavorite: false,
    isInShoppingList: false,
    purchasedAt: null,
    expiresAt: null,
    createdAt: '',
    updatedAt: '',
    deletedAt: null,
    categoryId: null,
    category: null,
}

/** The pantry with a list change made. */
function applyChange(pantry: Pantry, change: ListChange): Pantry {
    const items = pantry.pantryItems ?? []
    const isItem = (item: PantryItem, id: number, addedAs?: string) =>
        item.id === id ||
        (id < 0 && (item.id === serverIds.get(id) || (item.id > 0 && item.name === addedAs)))
    if ('itemIds' in change) {
        const cleared = (item: PantryItem) =>
            change.itemIds.some((id) => isItem(item, id, change.addedAs?.[id]))
        return {
            ...pantry,
            pantryItems: items.map((it) => (cleared(it) ? { ...it, isInShoppingList: false } : it)),
        }
    }
    const { id, ...fields } = change.patch
    const addedAs = change.addedAs ?? fields.name
    if (items.some((it) => isItem(it, id, addedAs))) {
        return {
            ...pantry,
            pantryItems: items.map((it) =>
                isItem(it, id, addedAs) ? patchItem(it, fields, pantry) : it,
            ),
        }
    }
    // Not there: an item added here, or one someone else has just deleted.
    if (id > 0) return pantry
    const added = { ...NEW_ITEM, id, name: addedAs, addedAs, pantryId: pantry.id }
    return { ...pantry, pantryItems: [...items, patchItem(added, fields, pantry)] }
}

/** Shows a list change at once, online or not, ahead of the server. */
async function showChange(queryClient: QueryClient, change: ListChange) {
    const key = ['pantry', change.householdId]
    await queryClient.cancelQueries({ queryKey: key })
    queryClient.setQueryData<Pantry>(key, (old) => old && applyChange(old, change))
}

/** Changes the server has answered, whose mutation TanStack still counts as pending
 *  while the pantry reloads. */
const answered = new WeakSet<object>()

/** A pantry fresh from the server, with the changes still on their way to it on top,
 *  so a reload while they're queued doesn't undo them on screen. */
export function withPendingChanges(
    queryClient: QueryClient,
    householdId: number,
    pantry: Pantry,
): Pantry {
    const changes = queryClient
        .getMutationCache()
        .findAll({ mutationKey: PANTRY_PATCH, status: 'pending' })
        .map((m) => m.state.variables as ListChange)
        .filter((c) => c.householdId === householdId && !answered.has(c))
    return changes.reduce(applyChange, pantry)
}

/** soupi won't take this change however often it's sent. Being told to slow down (429)
 *  isn't that: a long queue sent at once can trip the rate limit. */
function isRefused(error: unknown): boolean {
    return isClientError(error) && (error as ApiError).status !== 429
}

/** Registers how queued list changes run; call once signed in (needs the API). */
export function registerListChanges(queryClient: QueryClient, api: ApiClient) {
    queryClient.setMutationDefaults(PANTRY_PATCH, {
        mutationFn: (vars: PantryPatchVars) => savePatch(api, vars),
        onMutate: (change: PantryPatchVars) => showChange(queryClient, change),
        // Once the last queued change has reached the server (or been refused), reload
        // the truth. Not after each one: the next would wait for it, and it would
        // briefly undo the changes still queued.
        onSettled: (_data, _error, change: PantryPatchVars) => {
            answered.add(change)
            return queryClient.isMutating({ mutationKey: PANTRY_PATCH }) === 1
                ? queryClient.invalidateQueries({ queryKey: ['pantry', change.householdId] })
                : undefined
        },
        // Offline, TanStack pauses the mutation instead. Online but flaky (a store
        // with one bar): keep retrying network failures; never retry a refusal.
        retry: (count: number, error: unknown) => !isRefused(error) && count < 20,
        retryDelay: (attempt: number) => Math.min(1000 * 2 ** attempt, 30_000),
        // One at a time, in the order they were made: last write wins.
        scope: { id: 'pantry-item-patch' },
    })
    // Registered second: this overrides the function above, and the rest carries over.
    queryClient.setMutationDefaults(LIST_CLEAR, {
        mutationFn: (vars: ListClearVars) => clearFromList(api, vars),
    })
}
