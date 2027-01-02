import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ItemCategory } from '@shared/types'
import { item } from '../../shared/tests/builders'
import { listWidgetProps, listWidgetTimeline } from '../src/lib/listWidget'
import { followPantry, type SeenPantry } from '../src/lib/pantryWatch'
import { siriNames } from '../src/lib/siriNames'

const NOW = 1_800_000_000_000
const HOUR = 60 * 60 * 1000
const wanted = { isInShoppingList: true, isInStock: false }
const aisle = (id: number, sortOrder: number) =>
    ({ category: { id, name: `aisle ${id}`, sortOrder } as ItemCategory }) as const

describe('the shopping list widget', () => {
    it('shows what’s left to buy, in the order of the list', () => {
        const props = listWidgetProps([
            item(1, 'Salt', { ...wanted, ...aisle(1, 2) }),
            item(2, 'Milk', { ...wanted, ...aisle(2, 1) }),
            item(3, 'Eggs', { ...wanted, ...aisle(2, 1) }),
            item(4, 'Rice', { isInShoppingList: true }),
            item(5, 'Flour', { isInStock: false }),
        ])
        expect(props.items).toEqual(['eggs', 'milk', 'salt'])
        expect(props.count).toBe(3)
    })

    it('counts more than it has room for', () => {
        const many = Array.from({ length: 40 }, (_, i) => item(i, `item ${i}`, wanted))
        const props = listWidgetProps(many)
        expect(props.count).toBe(40)
        expect(props.items.length).toBeLessThan(40)
    })

    it('says it may be out of date a day after it was seen', () => {
        const seen = NOW - HOUR
        const entries = listWidgetTimeline([], seen, NOW)
        expect(entries.map((e) => [e.date.getTime(), e.props.old])).toEqual([
            [NOW, false],
            [seen + 24 * HOUR, true],
        ])
        const late = listWidgetTimeline([], seen, NOW + 48 * HOUR)
        expect(late.map((e) => e.props.old)).toEqual([true])
    })
})

describe('following the pantry', () => {
    beforeEach(() => vi.useFakeTimers({ now: NOW }))
    afterEach(() => vi.useRealTimers())

    it('reports changes, and a sign-out, but not an empty start', () => {
        const queryClient = new QueryClient()
        const seen: (SeenPantry | null)[] = []
        const stop = followPantry(queryClient, (pantry) => seen.push(pantry))
        void queryClient.prefetchQuery({ queryKey: ['user'], queryFn: () => new Promise(() => {}) })
        vi.advanceTimersByTime(100)
        expect(seen).toEqual([])

        const user = { defaultHouseholdId: 7, households: [{ id: 7 }] }
        queryClient.setQueryData(['user'], user)
        queryClient.setQueryData(['pantry', 7], { id: 1, pantryItems: [item(1, 'milk')] })
        vi.advanceTimersByTime(100)
        expect(seen).toHaveLength(1)
        expect(seen[0]?.items.map((it) => it.name)).toEqual(['milk'])

        queryClient.clear()
        vi.advanceTimersByTime(100)
        expect(seen).toHaveLength(2)
        expect(seen[1]).toBeNull()
        stop()
    })
})

it('teaches Siri each name once, the latest first', () => {
    const at = (updatedAt: string) => ({ updatedAt })
    expect(
        siriNames([
            item(1, 'milk', at('2026-01-01')),
            item(2, 'Oat milk ', at('2026-03-01')),
            item(3, 'Milk', at('2026-02-01')),
            item(4, ' ', at('2026-04-01')),
        ]),
    ).toEqual(['Oat milk', 'Milk'])
})
