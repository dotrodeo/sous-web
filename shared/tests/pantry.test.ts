import { describe, expect, it } from 'vitest'
import { findByName, stockOf, suggestItems, toggleStock } from '../pantryHelper'
import { item } from './builders'

describe('pantry helpers', () => {
    it('tells in, low and out apart', () => {
        expect(stockOf(item(1, 'a'))).toBe('in')
        expect(stockOf(item(1, 'a', { isLow: true }))).toBe('low')
        expect(stockOf(item(1, 'a', { isInStock: false, isLow: true }))).toBe('out')
    })

    it('puts a staple on the list when it runs out, and nothing else', () => {
        expect(toggleStock(item(1, 'a', { isFavorite: true }))).toEqual({
            isInStock: false,
            isInShoppingList: true,
        })
        expect(toggleStock(item(1, 'a'))).toEqual({ isInStock: false })
        expect(toggleStock(item(1, 'a', { isInStock: false, isFavorite: true }))).toEqual({
            isInStock: true,
        })
    })

    it('suggests known items, those starting with the text first', () => {
        const items = ['coconut milk', 'Milk', 'oat milk', 'milk powder', 'eggs'].map((n, i) =>
            item(i, n),
        )
        const names = (query: string, max?: number) =>
            suggestItems(items, query, max).map((i) => i.name)
        expect(names('mil')).toEqual(['Milk', 'milk powder', 'coconut milk', 'oat milk'])
        expect(names('milk oat')).toEqual(['oat milk'])
        expect(names('milk', 1)).toEqual(['Milk'])
        expect(names('  ')).toEqual([])
        expect(findByName(items, ' milk ')?.name).toBe('Milk')
        expect(findByName(items, 'mil')).toBeUndefined()
    })
})
