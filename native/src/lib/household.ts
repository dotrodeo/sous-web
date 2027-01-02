import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetch as streamingFetch } from 'expo/fetch'
import { useCallback, useState } from 'react'
import { staleQueryKeys } from '@shared/householdEvents'
import {
    LIST_CLEAR,
    PANTRY_PATCH,
    changeCount,
    newLocalId,
    withPendingChanges,
    type ListClearVars,
    type PantryPatchVars,
} from '@shared/offline'
import { pantryService } from '@shared/services'
import type { ItemCategory, PantryItem, PantryItemPatch } from '@shared/types'
import { fetchUser, resolveHousehold } from '@shared/user'
import { API_BASE_URL } from '../config'
import { api, getToken } from './client'
import { useWhileActive } from './device'
import { followEvents } from './events'

// Stable, so that lists built from them aren't rebuilt on every render.
const NO_ITEMS: PantryItem[] = []
const NO_CATEGORIES: ItemCategory[] = []

export function useHousehold() {
    const user = useQuery({ queryKey: ['user'], queryFn: () => fetchUser(api) })
    return { user, household: resolveHousehold(user.data) }
}

/** Loads some of the household's data again, after changing it. */
export function useReload() {
    const queryClient = useQueryClient()
    const householdId = useHousehold().household?.id
    return (...resources: string[]) =>
        Promise.all(
            resources.map((r) => queryClient.invalidateQueries({ queryKey: [r, householdId] })),
        )
}

/** The household's pantry, which the shopping list is part of, and every way to change
 *  it. Changes show at once and sync when they can, except deleting. */
export function usePantry() {
    const queryClient = useQueryClient()
    const { household } = useHousehold()
    const householdId = household?.id
    const query = useQuery({
        queryKey: ['pantry', householdId],
        enabled: householdId != null,
        queryFn: async () => {
            const pantry = await pantryService.fetch(api, householdId!)
            return withPendingChanges(queryClient, householdId!, pantry)
        },
    })
    const save = useMutation<unknown, Error, PantryPatchVars>({ mutationKey: PANTRY_PATCH })
    const clear = useMutation<unknown, Error, ListClearVars>({ mutationKey: LIST_CLEAR })
    const pantry = query.data
    const ids = householdId != null && pantry ? { householdId, pantryId: pantry.id } : null

    return {
        query,
        items: pantry?.pantryItems ?? NO_ITEMS,
        categories: pantry?.itemCategories ?? NO_CATEGORIES,
        /** False until there's something to change. */
        ready: ids != null,

        update(item: PantryItem, patch: PantryItemPatch) {
            if (!ids) return
            save.mutate({
                ...ids,
                patch: { name: item.name, ...patch, id: item.id },
                addedAs: item.id < 0 ? item.addedAs : undefined,
            })
        },
        add(name: string, patch: PantryItemPatch) {
            if (!ids) return
            save.mutate({ ...ids, patch: { ...patch, name: name.trim(), id: newLocalId() } })
        },
        /** Takes items off the list as one change. */
        takeOffList(items: PantryItem[]) {
            if (!ids || items.length === 0) return
            const added = items.filter((it) => it.id < 0 && it.addedAs)
            clear.mutate({
                ...ids,
                itemIds: items.map((it) => it.id),
                addedAs: added.length
                    ? Object.fromEntries(added.map((it) => [it.id, it.addedAs!]))
                    : undefined,
            })
        },
        /** Deletes for good. Needs a connection. */
        async remove(item: PantryItem) {
            if (!ids) return
            await pantryService.deleteItem(api, ids.householdId, ids.pantryId, item.id)
            await queryClient.invalidateQueries({ queryKey: ['pantry', householdId] })
        },
    }
}

/** Props for a RefreshControl: pulling down reloads the household's data. */
export function usePullToRefresh() {
    const [refreshing, setRefreshing] = useState(false)
    const queryClient = useQueryClient()
    const onRefresh = async () => {
        setRefreshing(true)
        await queryClient.refetchQueries({ type: 'active' })
        setRefreshing(false)
    }
    return { refreshing, onRefresh }
}

/** How many list changes haven't reached soupi yet. */
export function useUnsentChanges(): number {
    return useMutationState({
        filters: { mutationKey: PANTRY_PATCH, status: 'pending' },
        select: (m) => changeCount(m.state.variables as PantryPatchVars | ListClearVars),
    }).reduce((sum, n) => sum + n, 0)
}

/** Keeps the household's data live while the app is on screen. */
export function useHouseholdEvents(householdId: number | undefined) {
    const queryClient = useQueryClient()
    const follow = useCallback(
        (signal: AbortSignal) => {
            if (householdId == null) return
            void followEvents({
                url: `${API_BASE_URL}/events/${householdId}`,
                getToken,
                fetch: streamingFetch,
                signal,
                onOpen: () => void queryClient.invalidateQueries(),
                onEvent: (event) => {
                    for (const queryKey of staleQueryKeys(event, householdId)) {
                        void queryClient.invalidateQueries({ queryKey })
                    }
                },
            })
        },
        [householdId, queryClient],
    )
    useWhileActive(follow)
}
