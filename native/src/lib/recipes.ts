import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Alert } from 'react-native'
import { matchIngredientsToPantry } from '@shared/recipeHelper'
import { SCALE_STEPS, scaleIngredient } from '@shared/scale'
import {
    ingredientLinkService,
    pantryService,
    recipeService,
    swapGroupService,
} from '@shared/services'
import type { IngredientLink, Recipe, RecipeCompletion, SwapGroup } from '@shared/types'
import { api } from './client'
import { useOnline } from './device'
import { useHousehold, usePantry } from './household'

const NO_RECIPES: Recipe[] = []
const NO_LINKS: IngredientLink[] = []
const NO_SWAPS: SwapGroup[] = []
/** Live updates say when any of it changes, so opening a screen needn't ask again. */
const staleTime = 5 * 60_000

/** The household's recipes, with the fixes and swaps that decide what they match. */
export function useRecipes() {
    const { household } = useHousehold()
    const householdId = household?.id
    const enabled = householdId != null
    const query = useQuery({
        queryKey: ['recipes', householdId],
        enabled,
        staleTime,
        queryFn: () => recipeService.list(api, householdId!),
    })
    const links = useQuery({
        queryKey: ['ingredientLinks', householdId],
        enabled,
        staleTime,
        queryFn: () => ingredientLinkService.list(api, householdId!),
    })
    const swapGroups = useQuery({
        queryKey: ['swapGroups', householdId],
        enabled,
        staleTime,
        queryFn: () => swapGroupService.list(api, householdId!),
    })
    return {
        query,
        recipes: query.data ?? NO_RECIPES,
        links: links.data ?? NO_LINKS,
        swapGroups: swapGroups.data ?? NO_SWAPS,
    }
}

/** One recipe against the pantry, its lines scaled by a step of SCALE_STEPS. */
export function useRecipe(id: number, scaleIndex: number) {
    const { query, recipes, links, swapGroups } = useRecipes()
    const pantry = usePantry()
    const recipe = recipes.find((r) => r.id === id)
    const ingredients = useMemo(
        () =>
            recipe
                ? matchIngredientsToPantry(recipe, pantry.items, links, swapGroups).map((m) => ({
                      ...m,
                      line: scaleIngredient(m.ingredient.sentence, SCALE_STEPS[scaleIndex]),
                  }))
                : [],
        [recipe, pantry.items, links, swapGroups, scaleIndex],
    )
    return { query, recipe, ingredients, pantry, swapGroups }
}

/** Changes to recipes and how they match. They need a connection: unlike list changes,
 *  they aren't all safe to send twice. */
export function useRecipeChanges() {
    const queryClient = useQueryClient()
    const { household } = useHousehold()
    const pantryId = usePantry().query.data?.id
    const householdId = household?.id
    const reload = (...resources: string[]) =>
        Promise.all(
            resources.map((r) => queryClient.invalidateQueries({ queryKey: [r, householdId] })),
        )
    const link = async (name: string, pantryItemId: number | null, noMatch?: boolean) => {
        await ingredientLinkService.upsert(api, householdId!, { name, pantryItemId, noMatch })
        await reload('ingredientLinks')
    }

    return {
        async made(completion: RecipeCompletion) {
            await recipeService.complete(api, householdId!, completion.recipeId, completion)
            await reload('recipes', 'pantry', 'plan')
        },
        /** Matches an ingredient to a pantry item in every recipe; to none, it's something
         *  the household always has, or (`noMatch`) something it doesn't keep. */
        link,
        async unlink(linkId: number) {
            await ingredientLinkService.remove(api, householdId!, linkId)
            await reload('ingredientLinks')
        },
        /** Adds an ingredient to the pantry, in stock, and matches it to that. */
        async addToPantry(name: string, linkName: string) {
            const patch = { name, isInStock: true }
            const item = await pantryService.upsertItem(api, householdId!, pantryId!, patch)
            await reload('pantry')
            await link(linkName, item.id)
        },
        async allowSwaps(recipeId: number, name: string, allowed: boolean) {
            await swapGroupService.setForRecipe(api, householdId!, recipeId, { name, allowed })
            await reload('recipes')
        },
    }
}

/** Runs a change that needs a connection, then closes the sheet it was made in. */
export function useSaveAndClose() {
    const online = useOnline()
    const [saving, setSaving] = useState(false)
    const save = async (change: () => Promise<unknown>) => {
        if (saving) return
        if (online === false) {
            Alert.alert('you’re offline', 'this needs a connection. try again when you’re back.')
            return
        }
        setSaving(true)
        try {
            await change()
            router.back()
        } catch {
            Alert.alert('couldn’t save', 'check your connection and try again.')
        } finally {
            setSaving(false)
        }
    }
    return { saving, save }
}
