// Port of the pantry grouping/filtering logic in PantryViewModel.swift
// (inPantry + pantryItemsByCategory). CategoryWithItems is shared with the
// List tab (ListViewModel.swift).

import type { ItemCategory, PantryItem, PantryItemPatch } from './types'

export interface CategoryWithItems {
    name: string
    category: ItemCategory | null
    pantryItems: PantryItem[]
}

/** Days within which an expiry date counts as "expiring soon" (includes past). */
export const EXPIRING_WINDOW_DAYS = 4

/** True when the item has an expiry date that is past or within the window. */
export function isExpiringSoon(item: PantryItem): boolean {
    if (!item.expiresAt) return false
    const days = (new Date(item.expiresAt).getTime() - Date.now()) / 86_400_000
    return days <= EXPIRING_WINDOW_DAYS
}

/** Food items in stock or favorited, search-filtered, in-stock first then A→Z. */
export function inPantry(items: PantryItem[], searchText: string): PantryItem[] {
    const q = searchText.trim().toLowerCase()
    return items
        .filter((it) => (q ? it.name.toLowerCase().includes(q) : true))
        .filter((it) => !(it.category?.isNonFood ?? false) && (it.isInStock || it.isFavorite))
        .sort((a, b) => {
            if (a.isInStock !== b.isInStock) return a.isInStock ? -1 : 1
            return a.name.localeCompare(b.name)
        })
}

/** Shopping-list items (or all, in add mode), search-filtered, A→Z (ListViewModel). */
export function inShoppingList(
    items: PantryItem[],
    searchText: string,
    showAll: boolean,
): PantryItem[] {
    const q = searchText.trim().toLowerCase()
    return items
        .filter((it) => (q ? it.name.toLowerCase().includes(q) : true))
        .filter((it) => showAll || it.isInShoppingList)
        .sort((a, b) => a.name.localeCompare(b.name))
}

/** Group items by category (sorted by sortOrder); trailing "Uncategorized". */
export function groupByCategory(items: PantryItem[]): CategoryWithItems[] {
    const groups = new Map<number, { category: ItemCategory; items: PantryItem[] }>()
    for (const item of items) {
        const cat = item.category
        if (!cat) continue
        if (!groups.has(cat.id)) groups.set(cat.id, { category: cat, items: [] })
        groups.get(cat.id)!.items.push(item)
    }

    const result: CategoryWithItems[] = [...groups.values()].map((g) => ({
        name: g.category.name,
        category: g.category,
        pantryItems: g.items,
    }))

    const uncategorized = items.filter((it) => !it.category)
    if (uncategorized.length > 0) {
        result.push({ name: 'Uncategorized', category: null, pantryItems: uncategorized })
    }

    return result.sort(
        (a, b) => (a.category?.sortOrder ?? Infinity) - (b.category?.sortOrder ?? Infinity),
    )
}

export type Stock = 'in' | 'low' | 'out'

export const stockOf = (item: PantryItem): Stock =>
    !item.isInStock ? 'out' : item.isLow ? 'low' : 'in'

/** Marks an item out, or back in stock. A staple that runs out goes on the list. */
export function toggleStock(item: PantryItem): PantryItemPatch {
    return {
        isInStock: !item.isInStock,
        ...(item.isInStock && item.isFavorite ? { isInShoppingList: true } : {}),
    }
}

/** Every word typed appears in the name, ignoring case. */
export function matchesSearch(name: string, query: string): boolean {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    const n = name.toLowerCase()
    return words.every((w) => n.includes(w))
}

/** Items the household already knows that match what's being typed, names that start
 *  with it first. */
export function suggestItems(items: PantryItem[], query: string, max = 6): PantryItem[] {
    const typed = query.trim().toLowerCase()
    if (!typed) return []
    const starts = (it: PantryItem) => it.name.toLowerCase().startsWith(typed)
    return items
        .filter((it) => matchesSearch(it.name, typed))
        .sort((a, b) => Number(starts(b)) - Number(starts(a)) || a.name.localeCompare(b.name))
        .slice(0, max)
}

/** The item with exactly this name, ignoring case. */
export function findByName(items: PantryItem[], name: string): PantryItem | undefined {
    const wanted = name.trim().toLowerCase()
    return items.find((it) => it.name.trim().toLowerCase() === wanted)
}
