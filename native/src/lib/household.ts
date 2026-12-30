import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetch as streamingFetch } from 'expo/fetch'
import { useCallback } from 'react'
import { staleQueryKeys } from '@shared/householdEvents'
import {
    LIST_CLEAR,
    PANTRY_PATCH,
    changeCount,
    withPendingChanges,
    type ListClearVars,
    type PantryPatchVars,
} from '@shared/offline'
import { pantryService } from '@shared/services'
import { fetchUser, resolveHousehold } from '@shared/user'
import { API_BASE_URL } from '../config'
import { api, getToken } from './client'
import { useWhileActive } from './device'
import { followEvents } from './events'

export function useHousehold() {
    const user = useQuery({ queryKey: ['user'], queryFn: () => fetchUser(api) })
    return { user, household: resolveHousehold(user.data) }
}

export function usePantry(householdId: number | undefined) {
    const queryClient = useQueryClient()
    return useQuery({
        queryKey: ['pantry', householdId],
        enabled: householdId != null,
        queryFn: async () => {
            const pantry = await pantryService.fetch(api, householdId!)
            return withPendingChanges(queryClient, householdId!, pantry)
        },
    })
}

/** Check off, put on or take off the list. Shows at once and syncs when it can. */
export function useListPatch() {
    return useMutation<unknown, Error, PantryPatchVars>({ mutationKey: PANTRY_PATCH })
}

export function useListClear() {
    return useMutation<unknown, Error, ListClearVars>({ mutationKey: LIST_CLEAR })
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
