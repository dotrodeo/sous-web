import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { itemStatus, mealCompletion, toggleOnList } from '../cooking'
import {
    dayLabel,
    isoFromKey,
    planSummary,
    plannedDays,
    todayKey,
    upcomingDays,
    type DayKey,
} from '../plan'
import type { Meal, PlanDay, Recipe } from '../types'
import { ing, item, recipe } from './builders'

beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 31, 22, 0) }))
afterEach(() => vi.useRealTimers())

const on = (id: number, key: DayKey, recipes: Recipe[] = [], meals?: Meal[]) =>
    ({ id, date: key && isoFromKey(key), recipes, meals }) as PlanDay

describe('the plan', () => {
    it('names days by where the device is, over a new year', () => {
        expect(todayKey()).toBe('2026-12-31')
        expect(todayKey(1)).toBe('2027-01-01')
        expect([null, '2026-12-31', '2027-01-01', '2026-12-30'].map(dayLabel)).toEqual([
            'any time',
            'today',
            'tomorrow',
            'yesterday',
        ])
        expect(dayLabel('2027-01-03')).toContain('3')
    })

    it('starts with any time, then today, and leaves out days gone by', () => {
        const days = [on(1, '2027-01-02'), on(2, '2026-12-30'), on(3, '2026-12-31'), on(4, null)]
        expect(upcomingDays(days).map((d) => d.id)).toEqual([4, 3, 1])
    })

    it('says how ready everything planned is, with one day per date', () => {
        const pantryItems = [item(1, 'eggs'), item(2, 'rice', { isInStock: false })]
        const full = recipe(1, 'fried rice', [ing(1, 'eggs', 'eggs'), ing(2, 'rice', 'rice')])
        const bare = { ...full, ingredients: null }
        const eggs = {
            id: 1,
            name: 'eggs',
            items: [{ pantryItemId: 1, optional: false, pantryItem: pantryItems[0] }],
        } as Meal
        const days = plannedDays(
            [on(1, null), on(2, '2026-12-31', [bare]), on(3, '2026-12-31', [], [eggs])],
            { recipes: [full], pantryItems },
        )
        expect(days).toEqual([
            { key: null, dayId: 1, entries: [] },
            {
                key: '2026-12-31',
                dayId: 2,
                entries: [
                    { dayId: 3, kind: 'meal', id: 1, name: 'eggs', readiness: 0 },
                    { dayId: 2, kind: 'recipe', id: 1, name: 'fried rice', readiness: 1 },
                ],
            },
        ])
        expect(planSummary(days)).toBe('2 meals · 2 scheduled')
        expect(planSummary([])).toBe('nothing planned yet')
    })
})

describe('a meal’s items', () => {
    it('go on the list and come off it', () => {
        const low = item(1, 'milk', { isLow: true })
        const out = item(2, 'rice', { isInStock: false })
        const listed = { ...out, isInShoppingList: true }
        expect([item(3, 'eggs'), low, out, listed].map(itemStatus)).toEqual([
            'stock',
            'low',
            'add',
            'list',
        ])
        expect(toggleOnList(low)).toEqual({ name: 'milk', isInShoppingList: true })
        expect(toggleOnList(listed)).toEqual({ name: 'rice', isInShoppingList: false })
    })

    it('are marked low or used up when it’s made', () => {
        expect(mealCompletion({ 1: 'low', 2: 'out' })).toEqual({
            finishedPantryItems: [2],
            lowPantryItems: [1],
        })
    })
})
