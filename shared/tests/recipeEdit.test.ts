import { describe, expect, it } from 'vitest'
import {
    canSaveRecipe,
    changedPatch,
    findUrl,
    recipeDraft,
    recipePatch,
    retyped,
    textRow,
    toggledOptional,
    withImport,
} from '../recipeEdit'
import type { RecipeImport } from '../types'
import { ing, recipe } from './builders'

const saved = recipe(7, 'tacos', [
    ing(1, '8 tortillas', 'tortillas'),
    ing(2, 'cilantro', 'cilantro', true),
    ing(3, 'lime, optional', 'lime', true),
])

describe('the recipe form', () => {
    it('sends back what it was given, and only the changes when asked', () => {
        const draft = recipeDraft(saved)
        const before = recipePatch(draft)
        expect(before.ingredients).toEqual([
            { sentence: '8 tortillas', optional: false },
            { sentence: 'cilantro', optional: true },
            { sentence: 'lime, optional', optional: true },
        ])
        const changed = { ...draft, servings: ' 4 ' }
        expect(changedPatch(recipePatch(changed, 7), before)).toEqual({ id: 7, servings: '4' })
    })

    it('needs a name and an ingredient, and drops blank rows', () => {
        const draft = { ...recipeDraft(), name: 'toast' }
        expect(canSaveRecipe(draft)).toBe(false)
        const filled = { ...draft, ingredients: [textRow(' '), textRow('bread')] }
        expect(canSaveRecipe(filled)).toBe(true)
        expect(recipePatch(filled)).toMatchObject({
            ingredients: [{ sentence: 'bread', optional: false }],
            instructions: [],
            notes: null,
        })
        expect(recipePatch(filled)).not.toHaveProperty('source')
    })

    it('takes optional from the text until it’s set by hand', () => {
        const [plain, byHand] = recipeDraft(saved).ingredients
        const marked = toggledOptional(plain)
        expect(retyped(marked, 'corn tortillas').optional).toBe(true)
        expect(retyped(toggledOptional(marked), 'tortillas, optional').optional).toBe(false)
        expect(retyped(plain, 'tortillas, optional').optional).toBe(true)
        expect(retyped(retyped(plain, 'tortillas, optional'), 'tortillas').optional).toBe(false)
        expect(retyped(byHand, 'fresh cilantro').optional).toBe(true)
    })

    it('fills in from a page, keeping what the page doesn’t say', () => {
        const page = {
            name: 'miso soup',
            prepTime: null,
            cookTime: '10 min',
            servings: null,
            ingredients: ['4 cups dashi', 'scallions'],
            instructions: null,
            notes: 'video: example.com/v',
            optionalIngredients: [1],
        } satisfies RecipeImport
        const typed = { ...recipeDraft(), name: 'soup', prep: '5 min', notes: 'try it' }
        const draft = withImport(typed, page, 'https://example.com/miso')
        expect(recipePatch(draft)).toMatchObject({
            name: 'miso soup',
            prepTime: '5 min',
            cookTime: '10 min',
            ingredients: [
                { sentence: '4 cups dashi', optional: false },
                { sentence: 'scallions', optional: true },
            ],
            notes: 'try it\nvideo: example.com/v',
            source: 'https://example.com/miso',
        })
    })

    it('finds the address in what another app shares', () => {
        expect(findUrl('Miso soup\nhttps://example.com/miso?a=1 via Example')).toBe(
            'https://example.com/miso?a=1',
        )
        expect(findUrl('miso soup')).toBeUndefined()
    })
})
