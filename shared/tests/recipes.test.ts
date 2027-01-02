import { describe, expect, it, vi } from 'vitest'
import type { ApiClient } from '../api'
import { ingredientStatus, recipeCompletion, shopChange, toggleUsage, usableUp } from '../cooking'
import { matchIngredientsToPantry } from '../recipeHelper'
import { findRecipes, recipeRows, tagsInUse } from '../recipeList'
import { recipeService } from '../services'
import {
    formatRemaining,
    isRunning,
    pausedAt,
    remainingMs,
    restoreTimers,
    resumedAt,
    withMinuteMore,
} from '../timers'
import type { Recipe, RecipeTag } from '../types'
import { ing, item, link, recipe, timer } from './builders'

describe('a recipe’s ingredients', () => {
    const pantry = [
        item(1, 'flour'),
        item(2, 'butter', { isLow: true }),
        item(3, 'eggs', { isInStock: false }),
        item(4, 'milk', { isInStock: false, isInShoppingList: true }),
    ]
    const matched = matchIngredientsToPantry(
        recipe(1, 'pancakes', [
            ing(1, '1 cup flour', 'flour'),
            ing(2, '2 tbsp butter', 'butter'),
            ing(3, '2 eggs', 'eggs'),
            ing(4, '1 cup milk', 'milk'),
            ing(5, '1 tsp vanilla', 'vanilla'),
            ing(6, 'water', 'water'),
            ing(7, 'to taste', null),
        ]),
        pantry,
        [link('water')],
    )

    it('say how they stand', () => {
        expect(matched.map(ingredientStatus)).toEqual([
            'stock',
            'low',
            'add',
            'list',
            'add',
            'untracked',
            'unparsed',
        ])
    })

    it('go on the list, and off it again', () => {
        expect(matched.map((m) => shopChange(m)?.patch ?? null)).toEqual([
            null,
            { name: 'butter', isInShoppingList: true },
            { name: 'eggs', isInShoppingList: true, isInStock: false },
            { name: 'milk', isInShoppingList: false },
            { name: 'vanilla', isInShoppingList: true },
            null,
            null,
        ])
    })

    it('can be marked low or used up after cooking', () => {
        expect(usableUp(matched).map(({ item }) => item.id)).toEqual([1, 2, 3, 4])
        let usage = toggleUsage({}, 1, 'low')
        usage = toggleUsage(usage, 2, 'low')
        usage = toggleUsage(usage, 2, 'out')
        usage = toggleUsage(toggleUsage(usage, 3, 'out'), 3, 'out')
        expect(recipeCompletion(9, { usage, note: ' ' })).toEqual({
            recipeId: 9,
            finishedPantryItems: [2],
            lowPantryItems: [1],
        })
        const noted = recipeCompletion(9, { rating: -1, usage: {}, note: 'more salt' })
        expect(noted).toMatchObject({ rating: -1, finishedPantryItems: [] })
        expect(noted.note).toMatch(/^\w+ \d+: more salt$/)
    })
})

describe('the recipes list', () => {
    const tagged = (r: Recipe, ...names: string[]) => ({
        ...r,
        tags: names.map((name) => ({ name }) as RecipeTag),
    })
    const rows = recipeRows(
        [
            tagged(recipe(1, 'Toast', [ing(1, 'bread', 'bread')]), 'quick'),
            tagged(recipe(2, 'Omelette', [ing(2, '3 eggs', 'eggs')]), 'quick', 'breakfast'),
            recipe(3, 'Cake', [ing(3, '2 eggs', 'eggs'), ing(4, 'sugar', 'sugar')]),
        ],
        [item(1, 'eggs')],
    )
    const find = (query: string, tags: string[] = []) =>
        findRecipes(rows, { query, tags, sort: 'ready' })

    it('puts what’s ready first', () => {
        expect(find('').map((r) => [r.name, r.have, r.need])).toEqual([
            ['Omelette', 1, 1],
            ['Cake', 1, 2],
            ['Toast', 0, 1],
        ])
    })

    it('searches ingredients too, and filters by every tag', () => {
        expect(tagsInUse(rows)).toEqual(['breakfast', 'quick'])
        expect(find('egg').map((r) => r.via)).toEqual(['has eggs', 'has eggs'])
        expect(find('egg', ['quick', 'breakfast']).map((r) => r.name)).toEqual(['Omelette'])
        expect(find('cake')[0].via).toBe('')
    })

    it('loads every page', async () => {
        const get = vi.fn(async (_: string, query: { page: string }) =>
            Array.from({ length: query.page === '3' ? 7 : 100 }, () => ({})),
        )
        expect(await recipeService.list({ get } as unknown as ApiClient, 7)).toHaveLength(207)
        expect(get).toHaveBeenCalledTimes(3)
    })
})

describe('timers', () => {
    it('keep their time while paused', () => {
        const paused = pausedAt(timer(), 100_000)
        expect([isRunning(paused), remainingMs(paused, 900_000)]).toEqual([false, 500_000])
        expect(resumedAt(paused, 900_000).endsAt).toBe(1_400_000)
    })

    it('take another minute, even once done', () => {
        expect(withMinuteMore(timer(), 0).endsAt).toBe(660_000)
        // Ended while the app was in the background, so not marked done yet.
        expect(withMinuteMore(timer(), 900_000).endsAt).toBe(960_000)
        const again = withMinuteMore(timer({ done: true }), 700_000)
        expect([again.done, again.endsAt]).toEqual([false, 760_000])
        expect(withMinuteMore(pausedAt(timer(), 590_000)).pausedRemainingMs).toBe(70_000)
    })

    it('come back after a restart unless they ended long ago', () => {
        const saved = JSON.stringify([
            timer(),
            timer({ id: 'old', endsAt: -4_000_000 }),
            timer({ id: 'paused', endsAt: -4_000_000, pausedRemainingMs: 5000 }),
        ])
        expect(restoreTimers(saved, 0).map((t) => t.id)).toEqual(['t1', 'paused'])
        expect(restoreTimers('nonsense')).toEqual([])
    })

    it('read as minutes and seconds', () => {
        expect([581_000, 3_900_000, -5].map(formatRemaining)).toEqual(['9:41', '1:05:00', '0:00'])
    })
})
