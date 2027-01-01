import { expect, it } from 'vitest'
import type { PantryItem } from '@shared/types'
import { changedFields } from '../src/lib/changedFields'

it('keeps only what was edited', () => {
    const item = {
        name: 'milk',
        quantity: null,
        isInStock: true,
        isLow: true,
        expiresAt: '2027-03-01T05:00:00.000Z',
    } as PantryItem
    const same = { name: 'milk', quantity: null, expiresAt: '2027-03-01T00:00:00.000Z' }
    expect(changedFields(item, { ...same, isInStock: true, isLow: false })).toEqual({
        isLow: false,
    })
    expect(changedFields(item, { ...same, quantity: '2', expiresAt: null })).toEqual({
        quantity: '2',
        expiresAt: null,
    })
})
