import type { Timer } from '../timers'
import type { Ingredient, IngredientLink, PantryItem, PlanDay, Recipe } from '../types'

export const item = (id: number, name: string, extra: Partial<PantryItem> = {}) =>
    ({
        id,
        name,
        isInStock: true,
        isLow: false,
        isFavorite: false,
        isInShoppingList: false,
        category: null,
        deletedAt: null,
        ...extra,
    }) as PantryItem

export const ing = (id: number, sentence: string, name: string | null, optional = false) =>
    ({ id, sentence, item: name, optional }) as Ingredient

export const link = (name: string, extra: Partial<IngredientLink> = {}) =>
    ({
        id: 1,
        name,
        noMatch: false,
        pantryItemId: null,
        pantryItem: null,
        ...extra,
    }) as IngredientLink

export const recipe = (id: number, name: string, ingredients: Ingredient[], noSwaps?: string[]) =>
    ({ id, name, ingredients, notes: null, noSwaps }) as Recipe

export const day = (recipes: Recipe[], extra: Partial<PlanDay> = {}) =>
    ({ id: 1, date: null, recipes, ...extra }) as PlanDay

export const timer = (extra: Partial<Timer> = {}): Timer => ({
    id: 't1',
    key: '1:0:10 minutes',
    label: 'step 1 · 10 min',
    detail: 'soup',
    endsAt: 600_000,
    done: false,
    ...extra,
})
