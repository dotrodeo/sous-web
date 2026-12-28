// Port of RecipeHelper.swift. The Swift version memoizes ratios in a static
// cache cleared on refresh; here callers memoize via useMemo over the query
// data, so this stays a pure recompute.
//
// Matching (#39): a household's ingredient links come first (an ingredient
// name means a particular pantry item, isn't tracked at all, or isn't in the
// pantry); otherwise an ingredient matches a pantry item by name, word by word
// (ingredientMatch.ts).
//
// Swaps: when the ingredient itself isn't in stock, another one of its swap groups
// that is counts instead ("peanut oil" for "vegetable oil"). soupi's
// src/mcp/pantry-match.ts is a port of this file: change both together.

import { bestPantryMatch, sameName } from './ingredientMatch'
import type { Ingredient, IngredientLink, PantryItem, Recipe, SwapGroup } from './types'

/** An ingredient used in place of the recipe's: a pantry item that's in stock, or one
 *  the household always has (no pantry item). */
export interface Swap {
    group: SwapGroup
    name: string
    pantryItem: PantryItem | null
}

/** An ingredient paired with its best pantry match (DetailView.swift). */
export interface PantryMatchedIngredient {
    id: number
    ingredient: Ingredient
    pantryItem: PantryItem | null
    /** What a swap group offers instead, when the ingredient itself isn't in stock. */
    swap: Swap | null
    /** "Always have, don't track": counts as available, never shopped for. */
    untracked: boolean
    /** The household's link that decided this match, if any. */
    link: IngredientLink | null
    /** The line has no parsed item ("salt to taste") and no link, so there's nothing to
     *  match: neither missing nor present, and never shopped for (#46). */
    unparsed: boolean
}

/** The key links are saved under ("  Green  Onions " → "green onions"); the same
 *  normalization as soupi's. */
export function normalizeIngredientName(name: string): string {
    return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** An ingredient's name for matching: its parsed item, else the whole line. */
export function ingredientKey(ingredient: Ingredient): string {
    return normalizeIngredientName(ingredient.item ?? ingredient.sentence)
}

/** The match itself, before swaps. */
function matchByName(
    recipe: Recipe,
    pantryItems: PantryItem[],
    links: IngredientLink[],
): PantryMatchedIngredient[] {
    const byName = new Map(links.map((l) => [l.name, l]))
    return (recipe.ingredients ?? []).map((ingredient) => {
        const link = byName.get(ingredientKey(ingredient)) ?? null
        if (link && link.pantryItemId == null && !link.noMatch) {
            return {
                id: ingredient.id,
                ingredient,
                pantryItem: null,
                swap: null,
                untracked: true,
                link,
                unparsed: false,
            }
        }
        if (link) {
            const linked = pantryItems.find((p) => p.id === link.pantryItemId)
            // A link to an item that's since been deleted falls back to matching by name.
            if (linked) {
                return {
                    id: ingredient.id,
                    ingredient,
                    pantryItem: linked,
                    swap: null,
                    untracked: false,
                    link,
                    unparsed: false,
                }
            }
        }
        const item = ingredient.item?.trim()
        let pantryItem: PantryItem | null = null
        if (item) {
            // "Not in my pantry" rules out near matches ("tomato paste" for
            // "tomato sauce"), but an item by the ingredient's own name, such as
            // one added from the recipe since, still matches.
            pantryItem = link?.noMatch
                ? (pantryItems.find((p) => sameName(item, p.name)) ?? null)
                : bestPantryMatch(item, pantryItems, (p) => p.name)
        }
        return {
            id: ingredient.id,
            ingredient,
            pantryItem,
            swap: null,
            untracked: false,
            link: link?.noMatch ? link : null,
            unparsed: !item,
        }
    })
}

/** The swap groups an ingredient is in: by its own name, or the name of the pantry
 *  item the household linked it to. Names compare exactly (but for plurals and
 *  spacing), so "coconut milk" isn't swapped as "milk". */
export function swapGroupsFor(
    { ingredient, pantryItem, link }: PantryMatchedIngredient,
    groups: SwapGroup[],
): SwapGroup[] {
    const names = [ingredient.item ?? ingredient.sentence]
    if (pantryItem && link?.pantryItemId === pantryItem.id) names.push(pantryItem.name)
    return groups.filter((g) => g.items.some((i) => names.some((n) => sameName(n, i))))
}

/** The first ingredient of the groups that's in stock or always there, in the group's
 *  order; one that's running low only when nothing else is. */
function findSwap(
    groups: SwapGroup[],
    pantryItems: PantryItem[],
    links: IngredientLink[],
): Swap | null {
    let low: Swap | null = null
    for (const group of groups) {
        for (const name of group.items) {
            const link = links.find((l) => l.name === name)
            if (link && link.pantryItemId == null && !link.noMatch) {
                return { group, name, pantryItem: null }
            }
            const candidates = [
                ...pantryItems.filter((p) => p.id === link?.pantryItemId),
                ...pantryItems.filter((p) => sameName(name, p.name)),
            ].filter((p) => p.isInStock)
            const pantryItem = candidates.find((p) => !p.isLow) ?? candidates[0]
            if (!pantryItem) continue
            const swap = { group, name: pantryItem.name, pantryItem }
            if (!pantryItem.isLow) return swap
            low ??= swap
        }
    }
    return low
}

/** Whether the recipe turned swaps off for an ingredient. */
export function swapsOff(recipe: Recipe, ingredient: Ingredient): boolean {
    return (recipe.noSwaps ?? []).includes(ingredientKey(ingredient))
}

/** Match each recipe ingredient to a pantry item: by the household's links, then
 *  by name. One that's not in stock is then swapped for another of its swap groups,
 *  if any is, unless the recipe turned that off. */
export function matchIngredientsToPantry(
    recipe: Recipe,
    pantryItems: PantryItem[],
    links: IngredientLink[] = [],
    swapGroups: SwapGroup[] = [],
): PantryMatchedIngredient[] {
    return matchByName(recipe, pantryItems, links).map((m) => {
        if (m.untracked || m.unparsed || m.pantryItem?.isInStock) return m
        if (swapsOff(recipe, m.ingredient)) return m
        return { ...m, swap: findSwap(swapGroupsFor(m, swapGroups), pantryItems, links) }
    })
}

/** The pantry item a recipe would use for an ingredient: the swap's, if there's one. */
export function itemToUse(m: PantryMatchedIngredient): PantryItem | null {
    return m.swap ? m.swap.pantryItem : m.pantryItem
}

/** Whether an ingredient line says it's optional ("parsley, optional"); soupi's rule. */
export function mentionsOptional(sentence: string): boolean {
    return /\boptional\b/i.test(sentence)
}

/** How many of the recipe's required ingredients there are (need) and how many are
 *  covered: in stock, swapped or untracked (have). Optional ingredients count for neither,
 *  so one that's out of stock never makes a recipe look short (#60), and nor do
 *  unparsed lines, which can't be matched at all (#46). */
export function recipeAvailability(
    recipe: Recipe,
    pantryItems: PantryItem[] | null | undefined,
    links: IngredientLink[] = [],
    swapGroups: SwapGroup[] = [],
): { have: number; need: number } {
    const required = matchIngredientsToPantry(recipe, pantryItems ?? [], links, swapGroups).filter(
        (m) => !m.ingredient.optional && !m.unparsed,
    )
    return {
        have: required.filter((m) => m.untracked || m.swap || m.pantryItem?.isInStock).length,
        need: required.length,
    }
}

/** Fraction of the recipe's required ingredients available in the pantry (0…1). */
export function recipeRatio(
    recipe: Recipe,
    pantryItems: PantryItem[],
    links: IngredientLink[] = [],
    swapGroups: SwapGroup[] = [],
): number {
    const { have, need } = recipeAvailability(recipe, pantryItems, links, swapGroups)
    return need === 0 ? 0 : have / need
}
