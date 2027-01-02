import { describe, expect, it } from 'vitest'
import { highlight } from '../instructionHighlighter'
import { groupByCategory } from '../pantryHelper'
import { buildPlanShopping } from '../planShopping'
import { SCALE_STEPS, scaleIngredient, scaleServings } from '../scale'
import { sortRecipes } from '../recipeSort'
import type { ItemCategory, Meal } from '../types'
import { day, ing, item, link, recipe } from './builders'

const step = (name: string) => SCALE_STEPS.find((s) => s.name === name)!

describe('scaling', () => {
    it('scales leading amounts with kitchen fractions and fixes the unit', () => {
        expect(scaleIngredient('1 1/2 cups flour', step('third')).text).toBe('½ cup flour')
        expect(scaleIngredient('½ tsp salt', step('double')).text).toBe('1 tsp salt')
        expect(scaleIngredient('2-3 cloves garlic', step('double')).text).toBe('4-6 cloves garlic')
        expect(scaleIngredient('1 cup rice', step('triple')).text).toBe('3 cups rice')
    })

    it('leaves a line without a leading amount alone, and says when it has a number', () => {
        expect(scaleIngredient('salt to taste', step('double'))).toEqual({
            text: 'salt to taste',
            scaled: true,
        })
        expect(scaleIngredient('juice of 1 lemon', step('double')).scaled).toBe(false)
    })

    it('scales servings', () => {
        expect(scaleServings('4-6', step('half'))).toBe('2-3')
    })
})

describe('buildPlanShopping', () => {
    it('merges what the plan needs and the pantry lacks', () => {
        const pantry = [
            item(1, 'rice', { isInStock: false }),
            item(2, 'butter', { isLow: true }),
            item(3, 'onion'),
            item(4, 'tortillas', { isInStock: false, isInShoppingList: true }),
        ]
        const a = recipe(1, 'pilaf', [
            ing(1, '1 cup rice', 'rice'),
            ing(2, 'butter', 'butter'),
            ing(3, 'onion', 'onion'),
            ing(4, 'water', 'water'),
        ])
        const b = recipe(2, 'burrito bowl', [
            ing(5, 'rice', 'rice'),
            ing(6, 'black beans', 'black beans'),
            ing(7, 'cilantro, optional', 'cilantro', true),
        ])
        const tacos = {
            id: 1,
            name: 'tacos',
            items: [{ id: 1, pantryItemId: 4, optional: false, pantryItem: pantry[3] }],
        } as Meal
        const { rows, recipeCount } = buildPlanShopping(
            [day([a, b]), day([a], { id: 2, meals: [tacos] })],
            new Map(),
            pantry,
            [link('water')],
        )
        expect(recipeCount).toBe(3)
        expect(rows.map((r) => [r.name, r.status, r.recipes])).toEqual([
            ['black beans', 'missing', ['burrito bowl']],
            ['rice', 'missing', ['burrito bowl', 'pilaf']],
            ['butter', 'low', ['pilaf']],
            ['tortillas', 'listed', ['tacos']],
        ])
    })
})

describe('lists', () => {
    it("groups by category in the household's order, uncategorized last", () => {
        const cat = (id: number, name: string, sortOrder: number) =>
            ({ id, name, sortOrder }) as ItemCategory
        const groups = groupByCategory([
            item(1, 'soap'),
            item(2, 'milk', { category: cat(2, 'dairy', 2) }),
            item(3, 'kale', { category: cat(1, 'produce', 1) }),
        ])
        expect(groups.map((g) => g.name)).toEqual(['produce', 'dairy', 'Uncategorized'])
    })

    it('sorts ready recipes first, then by fewest missing', () => {
        const row = (name: string, have: number, need: number) => ({
            name,
            have,
            need,
            timesMade: 0,
            lastMade: null,
        })
        const rows = [
            row('none', 0, 3),
            row('two short', 1, 3),
            row('ready', 3, 3),
            row('one', 2, 3),
        ]
        expect(sortRecipes(rows, 'ready').map((r) => r.name)).toEqual([
            'ready',
            'one',
            'two short',
            'none',
        ])
    })

    it('marks ingredients in a step without losing any text', () => {
        const text = 'Whisk the eggs into the flour.'
        const segments = highlight(
            [
                { line: '2 eggs', name: 'eggs' },
                { line: '1 cup flour', name: 'flour' },
            ],
            text,
        )
        expect(segments.map((s) => s.text).join('')).toBe(text)
        expect(segments.filter((s) => s.isHighlighted).map((s) => s.text)).toEqual([
            'eggs',
            'flour',
        ])
    })
})
