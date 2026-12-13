// Port of RecipeHelper.swift. The Swift version memoizes ratios in a static
// cache cleared on refresh; here callers memoize via useMemo over the query
// data, so this stays a pure recompute.
//
// Matching (#39): a household's ingredient links come first (an ingredient
// name means a particular pantry item, isn't tracked at all, or isn't in the
// pantry); otherwise an ingredient matches a pantry item by name, word by word
// (ingredientMatch.ts).

import { bestPantryMatch, sameName } from './ingredientMatch'
import type { Ingredient, IngredientLink, PantryItem, Recipe } from './types'

/** An ingredient paired with its best pantry match (DetailView.swift). */
export interface PantryMatchedIngredient {
    id: number
    ingredient: Ingredient
    pantryItem: PantryItem | null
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

/** Match each recipe ingredient to a pantry item: by the household's links, then
 *  by name. */
export function matchIngredientsToPantry(
    recipe: Recipe,
    pantryItems: PantryItem[],
    links: IngredientLink[] = [],
): PantryMatchedIngredient[] {
    const byName = new Map(links.map((l) => [l.name, l]))
    return (recipe.ingredients ?? []).map((ingredient) => {
        const link = byName.get(ingredientKey(ingredient)) ?? null
        if (link && link.pantryItemId == null && !link.noMatch) {
            return {
                id: ingredient.id,
                ingredient,
                pantryItem: null,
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
            untracked: false,
            link: link?.noMatch ? link : null,
            unparsed: !item,
        }
    })
}

/** Whether an ingredient line says it's optional ("parsley, optional"); soupi's rule. */
export function mentionsOptional(sentence: string): boolean {
    return /\boptional\b/i.test(sentence)
}

/** How many of the recipe's required ingredients there are (need) and how many are
 *  covered: in stock, or untracked (have). Optional ingredients count for neither,
 *  so one that's out of stock never makes a recipe look short (#60), and nor do
 *  unparsed lines, which can't be matched at all (#46). */
export function recipeAvailability(
    recipe: Recipe,
    pantryItems: PantryItem[] | null | undefined,
    links: IngredientLink[] = [],
): { have: number; need: number } {
    const required = matchIngredientsToPantry(recipe, pantryItems ?? [], links).filter(
        (m) => !m.ingredient.optional && !m.unparsed,
    )
    return {
        have: required.filter((m) => m.untracked || m.pantryItem?.isInStock).length,
        need: required.length,
    }
}

/** Fraction of the recipe's required ingredients available in the pantry (0…1). */
export function recipeRatio(
    recipe: Recipe,
    pantryItems: PantryItem[],
    links: IngredientLink[] = [],
): number {
    const { have, need } = recipeAvailability(recipe, pantryItems, links)
    return need === 0 ? 0 : have / need
}
