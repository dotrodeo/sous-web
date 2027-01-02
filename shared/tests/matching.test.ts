import { describe, expect, it } from 'vitest'
import { bestPantryMatch, sameName } from '../ingredientMatch'
import { itemToUse, matchIngredientsToPantry, recipeAvailability } from '../recipeHelper'
import { searchRecipe, searchWords } from '../recipeSearch'
import type { IngredientLink, PantryItem, SwapGroup } from '../types'
import { ing, item, link, recipe } from './builders'

// soupi's tests/unit/mcp/pantry-match.test.ts covers its port of this logic: keep the
// cases in step.
const pick = (ingredient: string, names: string[]) => bestPantryMatch(ingredient, names, (n) => n)

describe('bestPantryMatch', () => {
    it('needs the same head noun', () => {
        expect(pick('tomato sauce', ['tomato paste'])).toBeNull()
        expect(pick('soy sauce', ['hot sauce'])).toBeNull()
        expect(pick('lime juice', ['lemon juice'])).toBeNull()
    })

    it('needs every word of the item in the ingredient', () => {
        expect(pick('green onion', ['red onion'])).toBeNull()
        expect(pick('boneless skinless chicken thighs', ['chicken thighs'])).toBe('chicken thighs')
    })

    it('ignores plurals, accents, spacing and one typo', () => {
        expect(pick('tomatoes', ['tomato'])).toBe('tomato')
        expect(pick('jalapeño', ['jalapeno'])).toBe('jalapeno')
        expect(pick('corn starch', ['cornstarch'])).toBe('cornstarch')
        expect(pick('worchestershire sauce', ['worcestershire sauce'])).toBe('worcestershire sauce')
    })

    it('prefers the most specific item', () => {
        expect(pick('extra virgin olive oil', ['oil', 'olive oil'])).toBe('olive oil')
    })

    it('sameName allows only the same name', () => {
        expect(sameName('Eggs', 'egg')).toBe(true)
        expect(sameName('large eggs', 'eggs')).toBe(false)
    })
})

describe('matchIngredientsToPantry', () => {
    const pantry = [
        item(1, 'green onions'),
        item(2, 'tomato paste'),
        item(3, 'butter', { isInStock: false }),
    ]

    it('uses links first, then names', () => {
        const matches = matchIngredientsToPantry(
            recipe(1, 'r', [
                ing(10, '2 scallions', 'scallions'),
                ing(11, 'water', 'water'),
                ing(12, '1 cup tomato sauce', 'tomato sauce'),
                ing(13, '2 tbsp butter', 'butter'),
                ing(14, 'salt to taste', null),
            ]),
            pantry,
            [
                link('scallions', { pantryItemId: 1 }),
                link('water'),
                link('tomato sauce', { noMatch: true }),
            ],
        )
        expect(matches.map((m) => [m.pantryItem?.id ?? null, m.untracked, m.unparsed])).toEqual([
            [1, false, false],
            [null, true, false],
            [null, false, false],
            [3, false, false],
            [null, false, true],
        ])
    })

    it('counts required, parsed ingredients that are in stock or untracked', () => {
        const r = recipe(1, 'r', [
            ing(10, 'green onions', 'green onions'),
            ing(11, 'water', 'water'),
            ing(12, 'butter', 'butter'),
            ing(13, 'parsley, optional', 'parsley', true),
            ing(14, 'salt to taste', null),
        ])
        expect(recipeAvailability(r, pantry, [link('water')])).toEqual({ have: 2, need: 3 })
    })
})

describe('swap groups', () => {
    const oils = {
        id: 1,
        name: 'neutral oils',
        items: ['vegetable oil', 'canola oil', 'light olive oil', 'peanut oil'],
    } as SwapGroup
    const out = { isInStock: false }
    const swapFor = (
        name: string,
        pantry: PantryItem[],
        opts: { group?: SwapGroup; links?: IngredientLink[]; noSwaps?: string[] } = {},
    ) => {
        const r = recipe(1, 'r', [ing(1, `1 cup ${name}`, name)], opts.noSwaps)
        const [m] = matchIngredientsToPantry(r, pantry, opts.links, [opts.group ?? oils])
        return m.swap?.name ?? null
    }

    it('uses another ingredient of the group that is in stock', () => {
        const pantry = [item(1, 'vegetable oil', out), item(2, 'peanut oil')]
        expect(swapFor('vegetable oil', pantry)).toBe('peanut oil')
        expect(swapFor('vegetable oil', [item(1, 'peanut oil', out)])).toBeNull()
        const r = recipe(1, 'r', [ing(1, '1 cup vegetable oil', 'vegetable oil')])
        const [m] = matchIngredientsToPantry(r, pantry, [], [oils])
        expect(itemToUse(m)?.id).toBe(2)
        expect(recipeAvailability(r, pantry, [], [oils])).toEqual({ have: 1, need: 1 })
    })

    it('leaves an ingredient that is in stock alone, even when low', () => {
        const pantry = [item(1, 'vegetable oil', { isLow: true }), item(2, 'peanut oil')]
        expect(swapFor('vegetable oil', pantry)).toBeNull()
    })

    it("goes by the group's order, with low items last", () => {
        const canola = item(1, 'canola oil')
        const peanut = item(2, 'peanut oil')
        expect(swapFor('vegetable oil', [peanut, canola])).toBe('canola oil')
        expect(swapFor('vegetable oil', [peanut, { ...canola, isLow: true }])).toBe('peanut oil')
    })

    it('matches names exactly on both sides', () => {
        expect(swapFor('vegetable oil', [item(1, 'extra virgin olive oil')])).toBeNull()
        const milks = { ...oils, items: ['milk', 'oat milk'] }
        expect(swapFor('coconut milk', [item(1, 'oat milk')], { group: milks })).toBeNull()
    })

    it("follows the household's ingredient links", () => {
        const links = [link('canola oil', { pantryItemId: 1 })]
        expect(swapFor('vegetable oil', [item(1, 'Crisco')], { links })).toBe('Crisco')
        expect(swapFor('vegetable oil', [], { links: [link('canola oil')] })).toBe('canola oil')
    })

    it('can be off for an ingredient of a recipe', () => {
        const pantry = [item(1, 'peanut oil')]
        expect(swapFor('Vegetable Oil', pantry, { noSwaps: ['vegetable oil'] })).toBeNull()
    })
})

describe('searchRecipe', () => {
    const curry = {
        ...recipe(1, 'Weeknight curry', [
            ing(1, '1 can chickpeas', 'chickpeas'),
            ing(2, '2 scallions', 'scallions'),
        ]),
        notes: 'use half the chili',
    }

    it('needs every word, in the name, an ingredient or the notes', () => {
        expect(searchRecipe(curry, searchWords('curry chickpeas'))).toEqual({
            via: ['chickpeas'],
            inNotes: false,
        })
        expect(searchRecipe(curry, searchWords('chili'))).toEqual({ via: [], inNotes: true })
        expect(searchRecipe(curry, searchWords('curry beef'))).toBeNull()
    })

    it('finds an ingredient by the pantry item it is linked to', () => {
        const links = [
            link('scallions', {
                pantryItemId: 9,
                pantryItem: { id: 9, name: 'green onions', deletedAt: null },
            }),
        ]
        expect(searchRecipe(curry, searchWords('green'), links)?.via).toEqual(['scallions'])
    })
})
