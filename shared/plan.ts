// The meal plan from today on: its days in order, and what's planned on each. A day is a
// key, 'YYYY-MM-DD', or null for "any time".
import { mealAvailability } from './meals'
import { recipeAvailability } from './recipeHelper'
import { readiness } from './recipeSort'
import type { IngredientLink, PantryItem, PlanDay, Recipe, SwapGroup } from './types'

export type DayKey = string | null

/** Plan dates are full ISO 8601 dates; only the day counts. */
export const dayKey = (date: string | null): DayKey => (date ? date.slice(0, 10) : null)

/** The date saved for a day: noon UTC, so that the day is the same in every time zone. */
export const isoFromKey = (key: string): string => `${key}T12:00:00.000Z`

/** Today where the device is, or some days after it. */
export function todayKey(daysAhead = 0): string {
    const d = new Date()
    d.setDate(d.getDate() + daysAhead)
    const two = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** "any time", "today", "tomorrow", "yesterday" or "Sun, Jan 4". */
export function dayLabel(key: DayKey): string {
    if (!key) return 'any time'
    if (key === todayKey()) return 'today'
    if (key === todayKey(1)) return 'tomorrow'
    if (key === todayKey(-1)) return 'yesterday'
    return new Date(`${key}T00:00:00`).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    })
}

/** "Any time" first, then today and later. Days that have gone by are left out. */
export function upcomingDays(days: PlanDay[]): PlanDay[] {
    const today = todayKey()
    const order = (d: PlanDay) => dayKey(d.date) ?? ''
    return days
        .filter((d) => d.date == null || order(d) >= today)
        .sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : 0))
}

/** A recipe, or a meal that isn't one (#67), on a day of the plan. */
export interface PlanEntry {
    dayId: number
    kind: 'recipe' | 'meal'
    id: number
    name: string
    /** How much of it is in the kitchen: 0 all, 1 some, 2 none. */
    readiness: 0 | 1 | 2
}

export interface PlannedDay {
    key: DayKey
    /** The day to add to. */
    dayId: number
    entries: PlanEntry[]
}

/** What decides how ready a planned recipe or meal is. */
export interface Kitchen {
    /** The full recipes: the plan's own copies can lack their ingredients. */
    recipes: Recipe[]
    pantryItems: PantryItem[]
    links?: IngredientLink[]
    swapGroups?: SwapGroup[]
}

/** What's planned on each of the days, A to Z. Two days saved for one date become one. */
export function plannedDays(days: PlanDay[], kitchen: Kitchen): PlannedDay[] {
    const { pantryItems, links, swapGroups } = kitchen
    const recipeById = new Map(kitchen.recipes.map((r) => [r.id, r]))
    const byKey = new Map<DayKey, PlannedDay>()
    for (const { id: dayId, date, recipes, meals = [] } of days) {
        const key = dayKey(date)
        const day = byKey.get(key) ?? { key, dayId, entries: [] }
        byKey.set(key, day)
        for (const planned of recipes) {
            const recipe = recipeById.get(planned.id) ?? planned
            day.entries.push({
                dayId,
                kind: 'recipe',
                id: recipe.id,
                name: recipe.name,
                readiness: readiness(recipeAvailability(recipe, pantryItems, links, swapGroups)),
            })
        }
        for (const meal of meals) {
            day.entries.push({
                dayId,
                kind: 'meal',
                id: meal.id,
                name: meal.name,
                readiness: readiness(mealAvailability(meal, pantryItems)),
            })
        }
    }
    const planned = [...byKey.values()]
    planned.forEach((d) => d.entries.sort((a, b) => a.name.localeCompare(b.name)))
    return planned
}

/** "3 meals · 2 scheduled" */
export function planSummary(days: PlannedDay[]): string {
    const count = (some: PlannedDay[]) => some.reduce((n, d) => n + d.entries.length, 0)
    const total = count(days)
    const scheduled = count(days.filter((d) => d.key != null))
    if (total === 0) return 'nothing planned yet'
    return `${total} meal${total === 1 ? '' : 's'}${scheduled ? ` · ${scheduled} scheduled` : ''}`
}
