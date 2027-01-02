// Meal ideas from the pantry (AI, soupi 2.11.0+), for users with aiEnabled.
import { ApiError } from './api'
import type { MealIdea, MealPatch } from './types'

/** The longest steer soupi takes. */
export const MAX_STEER = 80

/** Why ideas didn't come, in the app's words. */
export function ideasError(err: unknown): string {
    if (err instanceof ApiError) {
        if (err.status === 403) return 'ai features aren’t turned on for your account.'
        if (err.status === 429 && err.body?.includes('demo'))
            return 'that’s all the ai ideas this demo gets. the rest of the app is yours to explore.'
        if (err.status === 429) return 'that’s a lot of ideas. try again in a few minutes.'
        if (err.status === 503) return 'meal ideas aren’t set up on the server yet.'
    }
    return 'couldn’t get ideas. try again.'
}

/** The meal an idea becomes: its name and the pantry items it uses. */
export const ideaMeal = ({ name, uses }: MealIdea): MealPatch => ({
    name,
    items: uses.map(({ pantryItemId, optional }) => ({ pantryItemId, optional })),
})
