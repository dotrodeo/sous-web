import type { PantryItem } from '@shared/types'

/** iOS learns each name with each phrase, and only so many. */
const MOST_NAMES = 300

/** Names for Siri to know, each once whatever its case, the ones changed last first. */
export function siriNames(items: PantryItem[]): string[] {
    const names = new Map<string, string>()
    const latestFirst = [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    for (const { name } of latestFirst) {
        const key = name.trim().toLowerCase()
        if (key && !names.has(key)) names.set(key, name.trim())
    }
    return [...names.values()].slice(0, MOST_NAMES)
}
