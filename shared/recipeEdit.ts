// Editing a recipe: what the form holds, filling it in from a recipe or an imported page,
// and what saving it sends.
import { mentionsOptional } from './recipeHelper'
import type { Recipe, RecipeImport, RecipePatch } from './types'

/** An ingredient's or a step's line in the form. */
export interface EditRow {
    id: string
    text: string
    /** Ingredients only (#60): doesn't count as missing when it's out of stock. */
    optional?: boolean
    /** `optional` was set by hand; until then it follows the text ("…, optional"). */
    optionalSet?: boolean
}

export interface RecipeDraft {
    name: string
    prep: string
    cook: string
    servings: string
    ingredients: EditRow[]
    instructions: EditRow[]
    notes: string
    tags: string[]
    /** The page a new recipe was imported from. */
    source: string | null
}

let rowCount = 0
/** A row for a step, or a blank one. */
export const textRow = (text = ''): EditRow => ({ id: `row${++rowCount}`, text })

/** An ingredient's row; optional follows the text unless the saved flag disagrees with it. */
export function ingredientRow(text: string, optional?: boolean): EditRow {
    const detected = mentionsOptional(text)
    return {
        ...textRow(text),
        optional: optional ?? detected,
        optionalSet: optional != null && optional !== detected,
    }
}

/** An ingredient's row with other text. */
export const retyped = (row: EditRow, text: string): EditRow => ({
    ...row,
    text,
    optional: row.optionalSet ? row.optional : mentionsOptional(text),
})

/** An ingredient's row marked optional by hand, or not any more: it stops following its text. */
export const toggledOptional = (row: EditRow): EditRow => ({
    ...row,
    optional: !row.optional,
    optionalSet: true,
})

/** At least one row, so that there's somewhere to type. */
const orBlank = (rows: EditRow[]) => (rows.length ? rows : [textRow()])

/** The form for a recipe, or an empty one for a new recipe. */
export function recipeDraft(recipe?: Recipe): RecipeDraft {
    return {
        name: recipe?.name ?? '',
        prep: recipe?.prepTime ?? '',
        cook: recipe?.cookTime ?? '',
        servings: recipe?.servings ?? '',
        ingredients: orBlank(
            (recipe?.ingredients ?? []).map((i) => ingredientRow(i.sentence, i.optional)),
        ),
        instructions: orBlank((recipe?.instructions ?? []).map(textRow)),
        notes: recipe?.notes ?? '',
        tags: (recipe?.tags ?? []).map((t) => t.name),
        source: null,
    }
}

/** The form with what was read from a page. What the page didn't have stays as it was. */
export function withImport(draft: RecipeDraft, page: RecipeImport, url: string): RecipeDraft {
    const optional = new Set(page.optionalIngredients ?? [])
    return {
        ...draft,
        name: page.name || draft.name,
        prep: page.prepTime || draft.prep,
        cook: page.cookTime || draft.cook,
        servings: page.servings || draft.servings,
        ingredients: page.ingredients?.length
            ? // An "Optional:" section marks its lines; others go by their text.
              page.ingredients.map((t, i) => ingredientRow(t, optional.has(i) ? true : undefined))
            : draft.ingredients,
        instructions: page.instructions?.length
            ? page.instructions.map(textRow)
            : draft.instructions,
        // Keeps anything already typed in the notes.
        notes: [draft.notes.trim(), page.notes].filter(Boolean).join('\n'),
        source: page.source || url,
    }
}

/** A recipe needs a name and an ingredient. */
export const canSaveRecipe = (draft: RecipeDraft) =>
    draft.name.trim() !== '' && draft.ingredients.some((row) => row.text.trim() !== '')

/** What saving the form sends. Blank rows are dropped. */
export function recipePatch(draft: RecipeDraft, id?: number): RecipePatch {
    return {
        ...(id != null ? { id } : {}),
        name: draft.name.trim(),
        prepTime: draft.prep.trim(),
        cookTime: draft.cook.trim(),
        servings: draft.servings.trim(),
        ingredients: draft.ingredients
            .filter((row) => row.text.trim())
            .map((row) => ({ sentence: row.text.trim(), optional: !!row.optional })),
        instructions: draft.instructions.map((row) => row.text.trim()).filter(Boolean),
        notes: draft.notes.trim() || null,
        tags: draft.tags.map((name) => ({ name })),
        ...(draft.source ? { source: draft.source } : {}),
    }
}

/** The parts of a patch that `before` doesn't already say. What's left out stays as it is,
 *  including what someone else changed in the meantime. */
export function changedPatch(patch: RecipePatch, before: RecipePatch): RecipePatch {
    const old = new Map(Object.entries(before).map(([key, v]) => [key, JSON.stringify(v)]))
    return Object.fromEntries(
        Object.entries(patch).filter(([key, v]) => old.get(key) !== JSON.stringify(v)),
    )
}

/** The first web address in some text, such as what another app shares. */
export const findUrl = (text: string): string | undefined =>
    text.match(/https?:\/\/[^\s<>"]+/i)?.[0]
