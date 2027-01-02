// Editing a swap group: ingredients the household uses in place of each other.
import { sameName } from './ingredientMatch'
import { matchesSearch } from './pantryHelper'
import { normalizeIngredientName } from './recipeHelper'
import type { PantryItem, SwapGroup, SwapGroupPatch } from './types'

/** soupi's limits. */
export const MAX_SWAP_ITEM = 100
export const MAX_SWAP_NAME = 60

const has = (items: string[], name: string) => items.some((i) => sameName(i, name))

/** The ingredients with one more, unless it's blank or there already. */
export function withSwapItem(items: string[], typed: string): string[] {
    const item = normalizeIngredientName(typed)
    return !item || has(items, item) ? items : [...items, item]
}

/** Pantry items with the typed words, so that names match what's in the pantry. */
export function swapSuggestions(items: string[], typed: string, pantryItems: PantryItem[]) {
    if (!typed.trim()) return []
    return pantryItems
        .filter((p) => matchesSearch(p.name, typed) && !has(items, p.name))
        .slice(0, 5)
}

/** What saving sends. Without a name it's called after its first two ingredients. */
export function swapGroupPatch(
    id: number | undefined,
    name: string,
    items: string[],
): SwapGroupPatch {
    return {
        ...(id != null && { id }),
        name: name.trim() || items.slice(0, 2).join(' / ').slice(0, MAX_SWAP_NAME),
        items,
    }
}

/** The other ingredients of the groups, shortened to a few. */
export function swapNames(groups: SwapGroup[], name: string): string {
    const others = [...new Set(groups.flatMap((g) => g.items))].filter((i) => !sameName(i, name))
    return others.length > 3
        ? `${others.slice(0, 3).join(', ')} and ${others.length - 3} more`
        : others.join(', ')
}
