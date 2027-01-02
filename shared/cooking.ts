// What a recipe's ingredients mean for the pantry: how each one stands, what tapping it
// puts on the list, and what "I made this" sends. Both apps' recipe screens use it.
import { datedNote } from './notes'
import {
    ingredientKey,
    itemToUse,
    normalizeIngredientName,
    type PantryMatchedIngredient,
} from './recipeHelper'
import type {
    IngredientLink,
    MealCompletion,
    PantryItem,
    PantryItemPatch,
    Rating,
    RecipeCompletion,
} from './types'

/** How a pantry item stands for cooking with it. */
export type ItemStatus = 'stock' | 'low' | 'list' | 'add'
export type IngredientStatus = ItemStatus | 'untracked' | 'unparsed'

export function itemStatus(item: PantryItem | null | undefined): ItemStatus {
    if (item?.isInStock && !item.isLow) return 'stock'
    if (item?.isInShoppingList) return 'list'
    if (item?.isInStock && item.isLow) return 'low'
    return 'add'
}

export function ingredientStatus(m: PantryMatchedIngredient): IngredientStatus {
    if (m.untracked) return 'untracked'
    if (m.unparsed) return 'unparsed'
    if (m.swap && !m.swap.pantryItem) return 'untracked'
    return itemStatus(itemToUse(m))
}

export const INGREDIENT_STATUS_LABEL: Record<IngredientStatus, string> = {
    stock: 'in stock',
    low: 'running low — add to shopping list',
    list: 'on shopping list',
    add: 'add to shopping list',
    untracked: 'always have (not tracked)',
    unparsed: 'not matched to the pantry — pick an item',
}

/** What a row says about its match when it isn't obvious from its own name. */
export function matchNote(m: PantryMatchedIngredient): string | null {
    if (m.untracked) return 'always have'
    if (m.swap) return `using ${m.swap.name}`
    if (!m.pantryItem) return null
    return normalizeIngredientName(m.pantryItem.name) === ingredientKey(m.ingredient)
        ? null
        : `pantry: ${m.pantryItem.name}`
}

/** What a household's fix matches its ingredient to. */
export function linkTarget({ noMatch, pantryItemId, pantryItem }: IngredientLink): string {
    if (noMatch) return 'not in my pantry'
    if (pantryItemId == null) return 'always have (not tracked)'
    if (!pantryItem) return 'unknown item'
    return pantryItem.deletedAt
        ? `${pantryItem.name} (deleted, matched automatically)`
        : pantryItem.name
}

/** Puts a pantry item on the list, or takes it off. */
export function toggleOnList(item: PantryItem): PantryItemPatch & { name: string } {
    const status = itemStatus(item)
    return {
        name: item.name,
        // A low item goes on the list but stays in stock (there's still some).
        isInShoppingList: status === 'add' || status === 'low',
        ...(status === 'add' ? { isInStock: false } : {}),
    }
}

/** What tapping an ingredient's status changes: the pantry item to put on or take off the
 *  list, or (`item: null`) one to add by name. Null when there's nothing to shop for. */
export function shopChange(
    m: PantryMatchedIngredient,
): { item: PantryItem | null; patch: PantryItemPatch & { name: string } } | null {
    const status = ingredientStatus(m)
    if (status === 'unparsed' || status === 'stock' || status === 'untracked') return null
    const item = itemToUse(m)
    if (!item) {
        const name = m.ingredient.item ?? m.ingredient.sentence
        return { item, patch: { name, isInShoppingList: true } }
    }
    return { item, patch: toggleOnList(item) }
}

/** The ingredients with a pantry item behind them, which cooking can use up. */
export function usableUp(matched: PantryMatchedIngredient[]) {
    return matched.flatMap((m) => {
        const item = itemToUse(m)
        return item ? [{ m, item }] : []
    })
}

/** "I made this": pantry items now running low or used up, by pantry item id. */
export type Usage = Record<number, 'low' | 'out'>

/** Marks an item, or unmarks it when it was already marked that way. */
export function toggleUsage(usage: Usage, itemId: number, value: 'low' | 'out'): Usage {
    const next = { ...usage }
    if (next[itemId] === value) delete next[itemId]
    else next[itemId] = value
    return next
}

const marked = (usage: Usage, value: 'low' | 'out') =>
    Object.entries(usage)
        .filter(([, v]) => v === value)
        .map(([id]) => Number(id))

export function mealCompletion(usage: Usage): MealCompletion {
    return { finishedPantryItems: marked(usage, 'out'), lowPantryItems: marked(usage, 'low') }
}

export function recipeCompletion(
    recipeId: number,
    made: { rating?: Rating; usage: Usage; note: string },
): RecipeCompletion {
    const low = marked(made.usage, 'low')
    return {
        recipeId,
        ...(made.rating !== undefined ? { rating: made.rating } : {}),
        finishedPantryItems: marked(made.usage, 'out'),
        ...(low.length ? { lowPantryItems: low } : {}),
        ...(made.note.trim() ? { note: datedNote(made.note) } : {}),
    }
}
