import { useQueryClient } from '@tanstack/react-query'
import { householdService, pantryService, swapGroupService } from '@shared/services'
import type { ItemCategoryPatch, Pantry, SwapGroupPatch } from '@shared/types'
import { fetchUser, resolveHousehold } from '@shared/user'
import { api } from './client'
import { useHousehold, usePantry, useReload } from './household'

/** Changes to the household's settings. They need a connection. */
export function useSettingsChanges() {
    const queryClient = useQueryClient()
    const reload = useReload()
    const householdId = useHousehold().household?.id
    const pantryId = usePantry().query.data?.id

    return {
        async saveCategory(patch: ItemCategoryPatch) {
            await pantryService.upsertCategory(api, householdId!, pantryId!, patch)
            await reload('pantry')
        },
        /** Its items stay, without a category. */
        async removeCategory(id: number) {
            await pantryService.deleteCategory(api, householdId!, pantryId!, id)
            await reload('pantry')
        },
        /** Puts the categories in the order of these ids, here at once. */
        async sortCategories(ids: number[]) {
            await queryClient.cancelQueries({ queryKey: ['pantry', householdId] })
            queryClient.setQueryData<Pantry>(
                ['pantry', householdId],
                (pantry) =>
                    pantry && {
                        ...pantry,
                        itemCategories: (pantry.itemCategories ?? []).map((c) => ({
                            ...c,
                            sortOrder: ids.indexOf(c.id),
                        })),
                    },
            )
            try {
                await pantryService.updateCategorySortOrder(api, householdId!, pantryId!, ids)
            } finally {
                await reload('pantry')
            }
        },
        async saveSwaps(patch: SwapGroupPatch) {
            await swapGroupService.upsert(api, householdId!, patch)
            await reload('swapGroups')
        },
        async removeSwaps(id: number) {
            await swapGroupService.remove(api, householdId!, id)
            await reload('swapGroups')
        },
        /** Moves the user to the household with this code. Resolves to its name. */
        async join(code: string) {
            const { name } = await householdService.join(api, householdId!, code)
            await queryClient.invalidateQueries({ queryKey: ['user'] })
            return name
        },
        /** Leaves the household, and resolves to the name of the one the user is in now. */
        async leave() {
            await householdService.leave(api, householdId!)
            const user = await queryClient.fetchQuery({
                queryKey: ['user'],
                queryFn: () => fetchUser(api),
                staleTime: 0,
            })
            return resolveHousehold(user)?.name ?? 'your household'
        },
    }
}
