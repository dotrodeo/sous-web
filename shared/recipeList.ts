// The recipes list: each recipe with how ready it is to cook, then searched, filtered by
// tag and sorted.
import { recipeAvailability } from './recipeHelper'
import { searchRecipe, searchWords } from './recipeSearch'
import { sortRecipes, type RecipeSort } from './recipeSort'
import type { IngredientLink, PantryItem, Recipe, SwapGroup } from './types'

export interface RecipeRow {
    recipe: Recipe
    name: string
    /** Required ingredients there are, and how many it needs. */
    have: number
    need: number
    timesMade: number
    lastMade: string | null
    tags: string[]
}

export function recipeRows(
    recipes: Recipe[],
    pantryItems: PantryItem[],
    links: IngredientLink[] = [],
    swapGroups: SwapGroup[] = [],
): RecipeRow[] {
    return recipes.map((recipe) => ({
        recipe,
        name: recipe.name,
        ...recipeAvailability(recipe, pantryItems, links, swapGroups),
        timesMade: recipe.timesMade ?? 0,
        lastMade: recipe.lastMade,
        tags: (recipe.tags ?? []).map((t) => t.name),
    }))
}

/** Every tag in use, A to Z. */
export function tagsInUse(rows: RecipeRow[]): string[] {
    return [...new Set(rows.flatMap((r) => r.tags))].sort((a, b) => a.localeCompare(b))
}

/** The rows that have every tag and match the search, sorted. `via` says why one matched
 *  when its name doesn't (#40, #43). */
export function findRecipes(
    rows: RecipeRow[],
    {
        query,
        tags,
        sort,
        links = [],
    }: { query: string; tags: string[]; sort: RecipeSort; links?: IngredientLink[] },
): (RecipeRow & { via: string })[] {
    const words = searchWords(query)
    const matching = rows.flatMap((row) => {
        if (!tags.every((t) => row.tags.includes(t))) return []
        const hit = searchRecipe(row.recipe, words, links)
        if (!hit) return []
        const via = [hit.via.length && `has ${hit.via.join(', ')}`, hit.inNotes && 'in notes']
            .filter(Boolean)
            .join(' · ')
        return [{ ...row, via }]
    })
    return sortRecipes(matching, sort)
}
