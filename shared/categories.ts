// Pantry categories: the icons to pick from, and the order they're shown in.
import type { ItemCategory } from './types'

export const DEFAULT_CATEGORY_ICON = '🍽️'

// prettier-ignore
export const CATEGORY_ICONS = [
    '🥦', '🍞', '🧀', '🥪', '💊', '🍗', '🥫', '🧂', '🧊', '🥛', '🍎', '🥬',
    '🫙', '🧴', '🧻', '🍝', '🥚', '🐟', '🍫', '☕', '🧅', '🌶️', '🍋', '🧄',
]

export const inOrder = (categories: ItemCategory[]): ItemCategory[] =>
    [...categories].sort((a, b) => a.sortOrder - b.sortOrder)
