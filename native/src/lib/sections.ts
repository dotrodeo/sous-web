import { groupByCategory } from '@shared/pantryHelper'
import type { PantryItem } from '@shared/types'

/** SectionList sections, one per category. */
export function toSections(items: PantryItem[]) {
    return groupByCategory(items).map((group) => ({
        key: String(group.category?.id ?? 'none'),
        icon: group.category?.icon ?? '🗂️',
        title: group.name,
        data: group.pantryItems,
    }))
}
