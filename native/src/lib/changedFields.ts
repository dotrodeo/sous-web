import type { PantryItem, PantryItemPatch } from '@shared/types'
import { toDay } from './days'

/** The parts of a patch that differ from the item. */
export function changedFields(item: PantryItem, patch: PantryItemPatch): PantryItemPatch {
    const same = (key: string, value: unknown) =>
        key === 'expiresAt'
            ? toDay(item.expiresAt) === toDay(value as string | null)
            : (item[key as keyof PantryItem] ?? null) === value
    return Object.fromEntries(Object.entries(patch).filter(([key, value]) => !same(key, value)))
}
