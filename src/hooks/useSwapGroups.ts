import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useApi } from '../lib/useApi'
import { swapGroupService } from '@shared/services'
import type { SwapGroupPatch } from '@shared/types'
import { useActiveHousehold } from './useUser'

/** GET /household/{id}/swap-groups — ingredients used in place of each other. */
export function useSwapGroups() {
    const api = useApi()
    const household = useActiveHousehold()
    return useQuery({
        queryKey: ['swapGroups', household?.id],
        enabled: household != null,
        queryFn: () => swapGroupService.list(api, household!.id),
    })
}

/** POST /household/{id}/swap-groups — create a group, or replace one by id. */
export function useUpsertSwapGroup() {
    const api = useApi()
    const household = useActiveHousehold()
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (patch: SwapGroupPatch) => swapGroupService.upsert(api, household!.id, patch),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['swapGroups', household?.id] }),
    })
}

/** DELETE /household/{id}/swap-groups/{groupId} */
export function useDeleteSwapGroup() {
    const api = useApi()
    const household = useActiveHousehold()
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => swapGroupService.remove(api, household!.id, id),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['swapGroups', household?.id] }),
    })
}

/** PUT /household/{id}/recipes/{recipeId}/swaps — swaps for one ingredient, off or on. */
export function useSetRecipeSwap() {
    const api = useApi()
    const household = useActiveHousehold()
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ recipeId, ...body }: { recipeId: number; name: string; allowed: boolean }) =>
            swapGroupService.setForRecipe(api, household!.id, recipeId, body),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['recipe', household?.id] })
            qc.invalidateQueries({ queryKey: ['recipes', household?.id] })
        },
    })
}
