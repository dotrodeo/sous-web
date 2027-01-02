// Meal ideas from the pantry (soupi 2.11.0+): AI, for users with aiEnabled.
import { useMutation } from '@tanstack/react-query'
import { useApi } from '../lib/useApi'
import { mealIdeaService } from '@shared/services'
import type { MealIdeasRequest } from '@shared/types'
import { useActiveHousehold, useUser } from './useUser'

/** Whether this user can use AI features (an admin turns it on in soupi). */
export function useAiEnabled(): boolean {
    const { data } = useUser()
    return data?.aiEnabled === true
}

/** POST /household/{id}/meal-ideas: on demand, so a mutation, not a query. */
export function useSuggestMeals() {
    const api = useApi()
    const household = useActiveHousehold()
    return useMutation({
        mutationFn: (request: MealIdeasRequest) =>
            mealIdeaService.suggest(api, household!.id, request),
    })
}

/** POST /household/{id}/meal-ideas/dismissals: "not for us". */
export function useDismissMealIdea() {
    const api = useApi()
    const household = useActiveHousehold()
    return useMutation({
        mutationFn: (name: string) => mealIdeaService.dismiss(api, household!.id, name),
    })
}
