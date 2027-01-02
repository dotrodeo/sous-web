import { describe, expect, it } from 'vitest'
import { ApiError } from '../api'
import { inOrder } from '../categories'
import { linkTarget } from '../cooking'
import { ideaMeal, ideasError } from '../mealIdeas'
import {
    MAX_SWAP_NAME,
    swapGroupPatch,
    swapNames,
    swapSuggestions,
    withSwapItem,
} from '../swapGroups'
import type { Household, ItemCategory, MealIdea, SwapGroup, User } from '../types'
import { canLeave, normalizeTheme, othersIn } from '../user'
import { item, link } from './builders'

const group = (id: number, items: string[]) => ({ id, name: `group ${id}`, items }) as SwapGroup

describe('swaps', () => {
    it('adds an ingredient once, however it’s typed', () => {
        expect(withSwapItem(['butter'], ' Olive  Oil ')).toEqual(['butter', 'olive oil'])
        expect(withSwapItem(['butter'], 'Butter')).toEqual(['butter'])
        expect(withSwapItem(['butter'], '  ')).toEqual(['butter'])
    })

    it('suggests pantry items that aren’t in the group yet', () => {
        const pantry = [item(1, 'Olive Oil'), item(2, 'peanut oil'), item(3, 'milk')]
        expect(swapSuggestions(['olive oil'], 'oil', pantry).map((p) => p.id)).toEqual([2])
        expect(swapSuggestions([], ' ', pantry)).toEqual([])
    })

    it('names a group after its first two ingredients when it has no name', () => {
        const items = ['butter', 'olive oil', 'ghee']
        expect(swapGroupPatch(undefined, ' ', items)).toEqual({ name: 'butter / olive oil', items })
        expect(swapGroupPatch(4, ' fats ', items)).toEqual({ id: 4, name: 'fats', items })
        const long = swapGroupPatch(undefined, '', ['a'.repeat(50), 'b'.repeat(50)])
        expect(long.name).toHaveLength(MAX_SWAP_NAME)
    })

    it('lists the others of an ingredient’s groups, each once', () => {
        expect(swapNames([group(1, ['milk', 'oat milk'])], 'Milk')).toBe('oat milk')
        const two = [group(1, ['a', 'b', 'c']), group(2, ['a', 'c', 'd', 'e', 'f'])]
        expect(swapNames(two, 'a')).toBe('b, c, d and 2 more')
    })
})

describe('meal ideas', () => {
    it('says why none came', () => {
        expect(ideasError(new ApiError(403, ''))).toContain('aren’t turned on')
        expect(ideasError(new ApiError(429, ''))).toContain('in a few minutes')
        expect(ideasError(new ApiError(429, '', 'demo limit'))).toContain('this demo')
        expect(ideasError(new TypeError('network'))).toBe('couldn’t get ideas. try again.')
    })

    it('saves only what a meal keeps', () => {
        const uses = [{ pantryItemId: 8, name: 'spinach', optional: false }]
        expect(ideaMeal({ name: 'Pasta', cuisine: 'italian', uses } as MealIdea)).toEqual({
            name: 'Pasta',
            items: [{ pantryItemId: 8, optional: false }],
        })
    })
})

describe('the rest of settings', () => {
    it('says what an ingredient is matched to', () => {
        const milk = { pantryItemId: 1, pantryItem: item(1, 'milk') }
        expect(linkTarget(link('milk', milk))).toBe('milk')
        expect(linkTarget(link('water'))).toBe('always have (not tracked)')
        expect(linkTarget(link('saffron', { noMatch: true }))).toBe('not in my pantry')
        const gone = { pantryItemId: 1, pantryItem: item(1, 'milk', { deletedAt: '2027-01-01' }) }
        expect(linkTarget(link('milk', gone))).toContain('deleted')
    })

    it('puts categories in the household’s order without changing the original', () => {
        const categories = [3, 1, 2].map((sortOrder) => ({ id: sortOrder, sortOrder }))
        expect(inOrder(categories as ItemCategory[]).map((c) => c.id)).toEqual([1, 2, 3])
        expect(categories[0].sortOrder).toBe(3)
    })

    it('follows the device for a theme it doesn’t know', () => {
        expect(normalizeTheme('dark')).toBe('dark')
        expect(normalizeTheme('sepia')).toBe('system')
        expect(normalizeTheme(null)).toBe('system')
    })
})

describe('leaving a household', () => {
    const household = (members?: number) =>
        ({ id: 1, _count: members === undefined ? undefined : { members } }) as Household
    const user = (...households: Household[]) => ({ households }) as User

    it('counts everyone but you, when soupi says how many there are', () => {
        expect(othersIn(household(3))).toBe(2)
        expect(othersIn(household(1))).toBe(0)
        expect(othersIn(household())).toBeUndefined()
    })

    it('needs somewhere to go: others to leave it to, or another household', () => {
        expect(canLeave(user(household(2)), household(2))).toBe(true)
        expect(canLeave(user(household(1)), household(1))).toBe(false)
        expect(canLeave(user(household(1), household(4)), household(1))).toBe(true)
        expect(canLeave(user(household(), household()), household())).toBe(false)
    })
})
